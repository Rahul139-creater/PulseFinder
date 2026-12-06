import { z } from 'zod';
import {
  BloodRequest,
  Donor,
  MockMessage,
  BLOOD_GROUPS,
  BLOOD_COMPONENTS,
} from '../models/index.js';
import { resolveCoordinates } from '../services/hospitalQueryService.js';
import { maskPhone } from '../services/bedHoldService.js';
import { emitEvent } from '../sockets/socketManager.js';

const createBloodReqSchema = z.object({
  group: z.enum(BLOOD_GROUPS),
  component: z.enum(BLOOD_COMPONENTS).default('whole_blood'),
  units: z.coerce.number().int().min(1).max(20).default(1),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  pincode: z.string().trim().max(10).optional(),
  phone: z.string().trim().min(6).max(20),
  hospital_name: z.string().trim().max(150).optional(),
  note: z.string().trim().max(300).optional(),
});

const acceptBloodReqSchema = z.object({
  donor_phone: z.string().trim().min(6).max(20),
  donor_name: z.string().trim().max(100).optional(),
});

const createDonorSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(6).max(20),
  group: z.enum(BLOOD_GROUPS),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  pincode: z.string().trim().max(10).optional(),
  consent: z.literal(true, { errorMap: () => ({ message: 'Donor consent is required' }) }),
});

export async function postBloodRequestHandler(req, res, next) {
  try {
    const parsed = createBloodReqSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid blood request', details: parsed.error.flatten() });
    }
    const { lat, lng, pincode, ...rest } = parsed.data;
    const coords = await resolveCoordinates({ lat, lng, pincode });

    const bloodReq = await BloodRequest.create({
      ...rest,
      location: { type: 'Point', coordinates: [coords.lng, coords.lat] },
      status: 'open',
    });

    // Find nearby matching donors within 25 km
    const matchingDonors = await Donor.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [coords.lng, coords.lat] },
          distanceField: 'distance_meters',
          maxDistance: 25000,
          spherical: true,
          query: { group: rest.group, available: true },
        },
      },
      { $limit: 20 },
    ]);

    for (const d of matchingDonors.slice(0, 5)) {
      await MockMessage.create({
        channel: 'sms',
        to: d.phone,
        body: `PulseFinder Blood Alert: ${rest.units} unit(s) of ${rest.group} (${rest.component}) needed near ${coords.label}. Open PulseFinder Blood page to accept.`,
      }).catch(() => {});
    }

    const safePayload = {
      ...bloodReq.toObject(),
      phone: maskPhone(bloodReq.phone),
      phone_hidden: true,
    };

    emitEvent('blood:new', { request: safePayload, notifiedDonors: matchingDonors.length });

    res.status(201).json({
      request: safePayload,
      notifiedDonors: matchingDonors.length,
    });
  } catch (err) {
    next(err);
  }
}

export async function listBloodRequestsHandler(req, res, next) {
  try {
    const lat = req.query.lat ? Number(req.query.lat) : null;
    const lng = req.query.lng ? Number(req.query.lng) : null;
    const radiusKm = Number(req.query.radius) || 25;

    const activeFilter = {
      $or: [
        { status: 'open' },
        { status: 'matched', $or: [{ expires_at: null }, { expires_at: { $gt: new Date() } }] },
      ],
    };

    let list;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      list = await BloodRequest.aggregate([
        {
          $geoNear: {
            near: { type: 'Point', coordinates: [lng, lat] },
            distanceField: 'distance_meters',
            maxDistance: radiusKm * 1000,
            spherical: true,
            query: activeFilter,
          },
        },
        { $sort: { createdAt: -1 } },
        { $limit: 30 },
      ]);
    } else {
      list = await BloodRequest.find(activeFilter)
        .sort({ createdAt: -1 })
        .limit(30)
        .lean();
    }

    const safeList = list.map((r) => ({
      ...r,
      distance_km:
        typeof r.distance_meters === 'number'
          ? Number((r.distance_meters / 1000).toFixed(2))
          : null,
      phone: maskPhone(r.phone),
      phone_hidden: true,
    }));

    res.json({ requests: safeList });
  } catch (err) {
    next(err);
  }
}

export async function acceptBloodRequestHandler(req, res, next) {
  try {
    const parsed = acceptBloodReqSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Donor phone is required to accept' });
    }
    const bloodReq = await BloodRequest.findById(req.params.id);
    if (!bloodReq) return res.status(404).json({ error: 'Blood request not found' });
    if (bloodReq.status !== 'open') {
      return res.status(409).json({ error: `Request is already ${bloodReq.status}` });
    }

    const donor = await Donor.findOne({ phone: parsed.data.donor_phone });
    const now = new Date();
    bloodReq.status = 'matched';
    if (donor) bloodReq.accepted_by_donor_id = donor._id;
    bloodReq.accepted_donor_name = parsed.data.donor_name || donor?.name || 'Volunteer Donor';
    bloodReq.accepted_donor_phone = parsed.data.donor_phone;
    bloodReq.matched_at = now;
    bloodReq.expires_at = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours
    await bloodReq.save();

    emitEvent('blood:accepted', {
      requestId: String(bloodReq._id),
      group: bloodReq.group,
      donor_name: bloodReq.accepted_donor_name,
      donor_phone: bloodReq.accepted_donor_phone,
    });

    await MockMessage.create({
      channel: 'sms',
      to: bloodReq.phone,
      body: `PulseFinder: ${bloodReq.accepted_donor_name} (${bloodReq.accepted_donor_phone}) accepted your ${bloodReq.group} blood request!`,
    }).catch(() => {});

    // Reveal requester's phone ONLY to the accepting donor in this response
    res.json({
      ok: true,
      request: {
        ...bloodReq.toObject(),
        phone: bloodReq.phone,
        phone_hidden: false,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyBloodRequestsHandler(req, res, next) {
  try {
    const { id, phone } = req.query;
    const base = id ? { _id: id } : phone ? { phone: String(phone).trim() } : null;
    if (!base) return res.status(400).json({ error: 'Request id or phone is required' });

    const requests = await BloodRequest.find({
      ...base,
      status: { $in: ['open', 'matched'] },
      $or: [{ expires_at: null }, { expires_at: { $gt: new Date() } }],
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    res.json({ requests });
  } catch (err) {
    next(err);
  }
}

export async function cancelBloodRequestHandler(req, res, next) {
  try {
    const bloodReq = await BloodRequest.findById(req.params.id);
    if (!bloodReq) return res.status(404).json({ error: 'Blood request not found' });
    bloodReq.status = 'cancelled';
    await bloodReq.save();
    emitEvent('blood:new', { cancelledId: String(bloodReq._id) });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function postDonorHandler(req, res, next) {
  try {
    const parsed = createDonorSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid donor registration or missing consent', details: parsed.error.flatten() });
    }
    const { lat, lng, pincode, name, phone, group } = parsed.data;
    const coords = await resolveCoordinates({ lat, lng, pincode });

    const donor = await Donor.findOneAndUpdate(
      { phone },
      {
        $set: {
          name,
          group,
          location: { type: 'Point', coordinates: [coords.lng, coords.lat] },
          consent_at: new Date(),
          available: true,
        },
      },
      { new: true, upsert: true }
    ).lean();

    res.status(201).json({
      donor: {
        ...donor,
        phone: maskPhone(donor.phone),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getDonorByPhoneHandler(req, res, next) {
  try {
    const phone = String(req.query.phone || '').trim();
    if (!phone) return res.status(400).json({ error: 'Phone is required' });
    const donor = await Donor.findOne({ phone }).lean();
    if (!donor) return res.status(404).json({ error: 'Donor profile not found' });
    res.json({ donor });
  } catch (err) {
    next(err);
  }
}

export async function toggleDonorAvailabilityHandler(req, res, next) {
  try {
    const phone = String(req.body?.phone || '').trim();
    const donor = await Donor.findOne({ phone });
    if (!donor) return res.status(404).json({ error: 'Donor profile not found' });
    donor.available = !donor.available;
    await donor.save();
    res.json({ donor });
  } catch (err) {
    next(err);
  }
}

export async function deleteDonorByPhoneHandler(req, res, next) {
  try {
    const phone = String(req.query.phone || req.body?.phone || '').trim();
    if (!phone) return res.status(400).json({ error: 'Phone is required' });
    const deleted = await Donor.findOneAndDelete({ phone }).lean();
    if (!deleted) return res.status(404).json({ error: 'Donor profile not found' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
