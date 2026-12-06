import { z } from 'zod';
import { Ambulance, Hospital, Resource, Setting } from '../models/index.js';
import { resolveCoordinates } from '../services/hospitalQueryService.js';
import { emitEvent } from '../sockets/socketManager.js';

const requestAmbulanceSchema = z.object({
  hospital_id: z.string().min(10).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  pincode: z.string().trim().max(10).optional(),
  patient_phone: z.string().trim().min(6).max(20).optional(),
});

function startAmbulanceSimulation(ambulanceId, startCoords, targetCoords) {
  let step = 0;
  const totalSteps = 6;

  const timer = setInterval(async () => {
    step++;
    try {
      const ratio = step / totalSteps;
      const lng = Number((startCoords[0] + (targetCoords[0] - startCoords[0]) * ratio).toFixed(6));
      const lat = Number((startCoords[1] + (targetCoords[1] - startCoords[1]) * ratio).toFixed(6));
      const status = step >= totalSteps ? 'arrived' : 'en_route';
      const eta_min = Math.max(0, (totalSteps - step) * 2);

      await Ambulance.findByIdAndUpdate(ambulanceId, {
        $set: {
          status,
          location: { type: 'Point', coordinates: [lng, lat] },
        },
      });

      emitEvent('ambulance:location', {
        ambulanceId: String(ambulanceId),
        status,
        coordinates: [lng, lat],
        eta_min,
      });

      if (step >= totalSteps) {
        clearInterval(timer);
      }
    } catch {
      clearInterval(timer);
    }
  }, 2000);
}

export async function postAmbulanceRequestHandler(req, res, next) {
  try {
    const parsed = requestAmbulanceSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid ambulance request' });
    }
    const { hospital_id, lat, lng, pincode } = parsed.data;
    const target = await resolveCoordinates({ lat, lng, pincode });
    const targetCoords = [target.lng, target.lat];

    let ambulance = null;
    if (hospital_id) {
      ambulance = await Ambulance.findOne({ hospital_id, status: 'available' });
    }
    if (!ambulance) {
      ambulance = await Ambulance.findOne({ status: 'available' });
    }
    if (!ambulance) {
      ambulance = await Ambulance.findOne({});
    }
    if (!ambulance) {
      return res.status(404).json({ error: 'No ambulance available' });
    }

    const hospital = await Hospital.findById(ambulance.hospital_id).select('name location phone emergency_phone').lean();
    const startCoords = hospital?.location?.coordinates || ambulance.location?.coordinates || [77.209, 28.6139];

    ambulance.status = 'dispatched';
    ambulance.location = { type: 'Point', coordinates: startCoords };
    ambulance.target_location = { type: 'Point', coordinates: targetCoords };
    await ambulance.save();

    startAmbulanceSimulation(ambulance._id, startCoords, targetCoords);

    res.status(201).json({
      ambulance: {
        ...ambulance.toObject(),
        hospital,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAmbulanceByIdHandler(req, res, next) {
  try {
    const ambulance = await Ambulance.findById(req.params.id)
      .populate('hospital_id', 'name slug phone emergency_phone address')
      .lean();
    if (!ambulance) return res.status(404).json({ error: 'Ambulance not found' });
    res.json({ ambulance });
  } catch (err) {
    next(err);
  }
}

export async function getDisasterBoardHandler(_req, res, next) {
  try {
    const setting = await Setting.findOne({ key: 'disaster_mode' }).lean();
    const rawVal = setting?.value;
    const disaster_mode = typeof rawVal === 'object' ? Boolean(rawVal?.enabled) : Boolean(rawVal);
    const pincode = typeof rawVal === 'object' ? String(rawVal?.pincode || '') : '';
    const area = typeof rawVal === 'object' ? String(rawVal?.area || '') : '';
    const dLat = typeof rawVal === 'object' ? rawVal?.lat ?? null : null;
    const dLng = typeof rawVal === 'object' ? rawVal?.lng ?? null : null;

    let hospitals;
    if (disaster_mode && pincode) {
      const coords =
        dLat !== null && dLng !== null
          ? { lat: dLat, lng: dLng }
          : await resolveCoordinates({ pincode });
      hospitals = await Hospital.aggregate([
        {
          $geoNear: {
            near: { type: 'Point', coordinates: [coords.lng, coords.lat] },
            distanceField: 'distance_meters',
            maxDistance: 10000, // 10 km disaster zone around pincode
            spherical: true,
            query: { status: 'approved' },
          },
        },
        { $limit: 30 },
      ]);
    } else {
      hospitals = await Hospital.find({ status: 'approved' })
        .select('name slug type address pincode location phone emergency_phone trust_score')
        .limit(50)
        .lean();
    }

    const resources = await Resource.find({
      hospital_id: { $in: hospitals.map((h) => h._id) },
    }).lean();

    const resourcesByHospital = new Map();
    for (const r of resources) {
      const hid = String(r.hospital_id);
      if (!resourcesByHospital.has(hid)) resourcesByHospital.set(hid, []);
      resourcesByHospital.get(hid).push(r);
    }

    const summary = {
      totalBeds: 0,
      availableBeds: 0,
      totalIcu: 0,
      availableIcu: 0,
      totalVentilators: 0,
      availableVentilators: 0,
      totalOxygen: 0,
      availableOxygen: 0,
    };

    const board = hospitals.map((h) => {
      const hRes = resourcesByHospital.get(String(h._id)) || [];
      const map = {};
      for (const r of hRes) {
        map[r.type] = { total: r.total, available: r.available };
        if (['general', 'icu', 'nicu', 'emergency'].includes(r.type)) {
          summary.totalBeds += r.total;
          summary.availableBeds += r.available;
        }
        if (r.type === 'icu') {
          summary.totalIcu += r.total;
          summary.availableIcu += r.available;
        }
        if (r.type === 'ventilator') {
          summary.totalVentilators += r.total;
          summary.availableVentilators += r.available;
        }
        if (r.type === 'oxygen') {
          summary.totalOxygen += r.total;
          summary.availableOxygen += r.available;
        }
      }
      return {
        ...h,
        distance_km:
          typeof h.distance_meters === 'number'
            ? Number((h.distance_meters / 1000).toFixed(2))
            : null,
        resources: map,
      };
    });

    res.json({
      disaster_mode,
      pincode,
      area,
      lat: dLat,
      lng: dLng,
      summary,
      hospitals: board,
    });
  } catch (err) {
    next(err);
  }
}
