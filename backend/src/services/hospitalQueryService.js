import {
  Hospital,
  HospitalTiming,
  Department,
  HospitalScheme,
  Scheme,
  Resource,
  BloodStock,
  SearchLog,
  Announcement,
  City,
} from '../models/index.js';
import { env } from '../config/env.js';
import {
  geocodeIndianPincode,
  ensureNearbyHospitalsDiscovered,
} from './hospitalSyncService.js';

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

// Pincode fallback coordinates for Delhi areas (plus dynamic lookup from seeded hospitals)
const PINCODE_COORDS = {
  '110001': [77.209, 28.6139],
  '110002': [77.231, 28.6289],
  '110005': [77.188, 28.6519],
  '110017': [77.217, 28.5219],
  '110020': [77.274, 28.5419],
  '110023': [77.191, 28.5759],
  '110024': [77.241, 28.5679],
  '110032': [77.291, 28.6759],
  '110034': [77.141, 28.6959],
  '110040': [77.094, 28.7789],
  '110058': [77.084, 28.6219],
  '110070': [77.157, 28.5199],
  '110075': [77.054, 28.5689],
  '110085': [77.114, 28.7089],
  '110091': [77.304, 28.6019],
};

export async function lookupPincodeDetails(rawPin) {
  const cleanPin = String(rawPin || '').trim();
  if (!/^\d{6}$/.test(cleanPin)) return null;

  let area = '';
  let city = '';
  let state = '';
  let lat = PINCODE_COORDS[cleanPin]?.[1] ?? null;
  let lng = PINCODE_COORDS[cleanPin]?.[0] ?? null;

  try {
    const resp = await fetch(`https://api.postalpincode.in/pincode/${cleanPin}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (resp.ok) {
      const json = await resp.json();
      const po = json?.[0]?.PostOffice?.[0];
      if (po) {
        area = po.Name || '';
        city = po.District || '';
        state = po.State || '';
      }
    }
  } catch {
    // ignore network timeout
  }

  if (lat === null || lng === null) {
    try {
      const nomResp = await fetch(
        `https://nominatim.openstreetmap.org/search?postalcode=${cleanPin}&country=India&format=json&limit=1`,
        {
          headers: { 'User-Agent': 'PulseFinder/1.0' },
          signal: AbortSignal.timeout(4000),
        }
      );
      if (nomResp.ok) {
        const nomJson = await nomResp.json();
        if (nomJson?.[0]) {
          lat = Number(nomJson[0].lat);
          lng = Number(nomJson[0].lon);
        }
      }
    } catch {
      // ignore network timeout
    }
  }

  // Fallback: geocode by City + State from India Post if postalcode search returned empty
  if ((lat === null || lng === null) && (city || area)) {
    try {
      const qStr = [city || area, state, 'India'].filter(Boolean).join(', ');
      const nomCityResp = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(qStr)}&format=json&limit=1`,
        {
          headers: { 'User-Agent': 'PulseFinder/1.0' },
          signal: AbortSignal.timeout(4000),
        }
      );
      if (nomCityResp.ok) {
        const nomCityJson = await nomCityResp.json();
        if (nomCityJson?.[0]) {
          lat = Number(nomCityJson[0].lat);
          lng = Number(nomCityJson[0].lon);
        }
      }
    } catch {
      // ignore network timeout
    }
  }

  const parts = [city || area, state].filter(Boolean);
  const label = parts.length ? `${parts.join(', ')} (${cleanPin})` : `Pincode ${cleanPin}`;

  return {
    pincode: cleanPin,
    area: area || city || '',
    city: city || '',
    state: state || '',
    label,
    lat,
    lng,
  };
}

export async function resolveCoordinates({ lat, lng, pincode }) {
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return { lng, lat, label: `${lat.toFixed(3)}, ${lng.toFixed(3)}` };
  }
  if (pincode) {
    const cleanPin = String(pincode).trim();
    if (PINCODE_COORDS[cleanPin]) {
      const [pLng, pLat] = PINCODE_COORDS[cleanPin];
      return { lng: pLng, lat: pLat, label: `Pincode ${cleanPin}` };
    }
    const hospitalByPin = await Hospital.findOne({ pincode: cleanPin, status: 'approved' }).lean();
    if (hospitalByPin?.location?.coordinates) {
      return {
        lng: hospitalByPin.location.coordinates[0],
        lat: hospitalByPin.location.coordinates[1],
        label: `Pincode ${cleanPin}`,
      };
    }
    if (env.nodeEnv !== 'test') {
      const geoPin = await geocodeIndianPincode(cleanPin);
      if (geoPin) return geoPin;
      const details = await lookupPincodeDetails(cleanPin);
      if (details?.lat !== null && details?.lng !== null) {
        return { lng: details.lng, lat: details.lat, label: details.label };
      }
    }
  }
  return { lng: env.city.lng, lat: env.city.lat, label: env.city.name };
}

export function computeFreshness(updatedAt) {
  if (!updatedAt) {
    return { status: 'call_to_confirm', label: 'Call to confirm', color: 'grey', minutesAgo: null };
  }
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(updatedAt).getTime()) / 60000));
  if (diffMin < 30) {
    return { status: 'fresh', label: 'Fresh', color: 'green', minutesAgo: diffMin };
  }
  if (diffMin <= 180) {
    return { status: 'may_have_changed', label: 'May have changed', color: 'amber', minutesAgo: diffMin };
  }
  return { status: 'call_to_confirm', label: 'Call to confirm', color: 'grey', minutesAgo: diffMin };
}

function freshnessRank(status) {
  if (status === 'fresh') return 3;
  if (status === 'may_have_changed') return 2;
  return 1;
}

export function computeIsOpenNow(hospital, timings = []) {
  if (hospital.is_24x7) return true;
  const now = new Date();
  const dayKey = DAY_KEYS[now.getDay()];
  const todayTiming = timings.find((t) => t.day === dayKey);
  if (!todayTiming || todayTiming.is_closed) return false;

  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return hhmm >= todayTiming.open_time && hhmm <= todayTiming.close_time;
}

async function enrichHospitals(rawHospitals) {
  if (!rawHospitals.length) return [];
  const hospitalIds = rawHospitals.map((h) => h._id);

  const [resources, timings, departments, hospSchemes, allSchemes] = await Promise.all([
    Resource.find({ hospital_id: { $in: hospitalIds } }).lean(),
    HospitalTiming.find({ hospital_id: { $in: hospitalIds } }).lean(),
    Department.find({ hospital_id: { $in: hospitalIds } }).lean(),
    HospitalScheme.find({ hospital_id: { $in: hospitalIds } }).lean(),
    Scheme.find({}).lean(),
  ]);

  const schemeMap = new Map(allSchemes.map((s) => [String(s._id), s.name]));

  return rawHospitals.map((h) => {
    const idStr = String(h._id);
    const hResources = resources.filter((r) => String(r.hospital_id) === idStr);
    const hTimings = timings.filter((t) => String(t.hospital_id) === idStr);
    const hDepts = departments.filter((d) => String(d.hospital_id) === idStr);
    const hSchemeNames = hospSchemes
      .filter((hs) => String(hs.hospital_id) === idStr)
      .map((hs) => schemeMap.get(String(hs.scheme_id)))
      .filter(Boolean);

    const latestUpdate = hResources.reduce((latest, r) => {
      const t = r.updated_at ? new Date(r.updated_at).getTime() : 0;
      return t > latest ? t : latest;
    }, 0);

    const resourceMap = {};
    for (const r of hResources) {
      resourceMap[r.type] = {
        total: r.total,
        available: r.available,
        updated_at: r.updated_at,
      };
    }

    const is_open_now = computeIsOpenNow(h, hTimings);
    const freshness = computeFreshness(latestUpdate || null);
    const distance_km =
      typeof h.distance_meters === 'number'
        ? Number((h.distance_meters / 1000).toFixed(2))
        : null;

    return {
      ...h,
      distance_km,
      is_open_now,
      freshness,
      resources: resourceMap,
      departments: hDepts,
      schemes: hSchemeNames,
      timings: hTimings,
    };
  });
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTextFilter(q) {
  const clean = String(q || '').trim();
  if (!clean) return null;
  const exact = escapeRegex(clean);
  const patterns = [exact];
  // Phonetic/typo-friendly prefix fallback (e.g. "inder" -> matches "Indraprastha")
  if (clean.length >= 4) {
    patterns.push(escapeRegex(clean.slice(0, 3)));
  }
  const combined = new RegExp(patterns.join('|'), 'i');
  return {
    $or: [
      { name: combined },
      { address: combined },
      { pincode: combined },
    ],
  };
}

export async function suggestHospitals(q) {
  const clean = String(q || '').trim();
  if (!clean) return [];

  const exactRegex = new RegExp(escapeRegex(clean), 'i');
  let matches = await Hospital.find({
    status: 'approved',
    $or: [{ name: exactRegex }, { address: exactRegex }, { pincode: exactRegex }],
  })
    .select('name slug address pincode type')
    .limit(6)
    .lean();

  // If fewer than 6 matches and query >= 4 chars, also include 3-char prefix matches (e.g. "inder" -> "Indraprastha")
  if (matches.length < 6 && clean.length >= 4) {
    const prefixRegex = new RegExp(escapeRegex(clean.slice(0, 3)), 'i');
    const existingIds = matches.map((m) => m._id);
    const extra = await Hospital.find({
      status: 'approved',
      _id: { $nin: existingIds },
      $or: [{ name: prefixRegex }, { address: prefixRegex }],
    })
      .select('name slug address pincode type')
      .limit(6 - matches.length)
      .lean();
    matches = [...matches, ...extra];
  }

  return matches;
}

export async function searchNearbyHospitals(params) {
  const {
    lat,
    lng,
    pincode,
    radius = 10,
    resourceType,
    emergencyType,
    type,
    scheme,
    openNow,
    is24x7,
    q,
    logSearch = true,
  } = params;

  const coords = await resolveCoordinates({ lat, lng, pincode });
  if (!q) {
    await ensureNearbyHospitalsDiscovered({
      lat: coords.lat,
      lng: coords.lng,
      radiusKm: Math.max(Number(radius), 30),
      minHospitals: 5,
    });
  }
  // When searching by name/text, search city-wide (50 km) unless radius is larger
  const effectiveRadiusKm = q ? Math.max(Number(radius), 50) : Number(radius);
  const maxDistanceMeters = effectiveRadiusKm * 1000;

  const matchStage = { status: 'approved' };
  if (type) matchStage.type = type;
  if (is24x7 === true || is24x7 === 'true') matchStage.is_24x7 = true;
  if (q) {
    const exactRegex = new RegExp(escapeRegex(q.trim()), 'i');
    matchStage.$or = [
      { name: exactRegex },
      { address: exactRegex },
      { pincode: exactRegex },
    ];
  }

  let rawHospitals = await Hospital.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [coords.lng, coords.lat] },
        distanceField: 'distance_meters',
        maxDistance: maxDistanceMeters,
        spherical: true,
        query: matchStage,
      },
    },
    { $limit: 50 },
  ]);

  // If text search had 0 exact matches and query >= 4 chars, try phonetic prefix fallback
  if (!rawHospitals.length && q && q.trim().length >= 4) {
    const fallbackMatch = { ...matchStage, ...buildTextFilter(q) };
    rawHospitals = await Hospital.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [coords.lng, coords.lat] },
          distanceField: 'distance_meters',
          maxDistance: maxDistanceMeters,
          spherical: true,
          query: fallbackMatch,
        },
      },
      { $limit: 50 },
    ]);
  }

  let enriched = await enrichHospitals(rawHospitals);

  if (openNow === true || openNow === 'true') {
    enriched = enriched.filter((h) => h.is_open_now);
  }
  if (scheme) {
    const schemeLower = scheme.toLowerCase();
    enriched = enriched.filter((h) =>
      h.schemes.some((s) => s.toLowerCase().includes(schemeLower))
    );
  }
  if (emergencyType) {
    enriched = enriched.filter((h) =>
      h.departments.some((d) => d.emergency_types?.includes(emergencyType))
    );
  }

  // Order: has needed resource -> open now -> distance -> freshness -> trust score
  enriched.sort((a, b) => {
    const aHas = resourceType
      ? (a.resources[resourceType]?.available || 0) > 0
      : Object.values(a.resources).some((r) => r.available > 0);
    const bHas = resourceType
      ? (b.resources[resourceType]?.available || 0) > 0
      : Object.values(b.resources).some((r) => r.available > 0);
    if (aHas !== bHas) return bHas ? 1 : -1;

    if (a.is_open_now !== b.is_open_now) return b.is_open_now ? 1 : -1;

    const distDiff = (a.distance_km ?? 999) - (b.distance_km ?? 999);
    if (Math.abs(distDiff) > 0.05) return distDiff;

    const fDiff = freshnessRank(b.freshness.status) - freshnessRank(a.freshness.status);
    if (fDiff !== 0) return fDiff;

    return (b.trust_score || 0) - (a.trust_score || 0);
  });

  if (logSearch) {
    const city = await City.findOne({ active: true }).lean();
    await SearchLog.create({
      city_id: city?._id || null,
      emergency_type: emergencyType || null,
      resource_type: resourceType || null,
      radius: Number(radius),
      result_count: enriched.length,
      area_label: coords.label,
      location: { type: 'Point', coordinates: [coords.lng, coords.lat] },
    }).catch(() => {});
  }

  return {
    center: { lat: coords.lat, lng: coords.lng, label: coords.label },
    radius: Number(radius),
    count: enriched.length,
    hospitals: enriched,
  };
}

export async function getHospitalBySlug(slug) {
  const hospital = await Hospital.findOne({ slug, status: 'approved' }).lean();
  if (!hospital) return null;

  const [enriched] = await enrichHospitals([hospital]);
  const bloodStock = await BloodStock.find({ hospital_id: hospital._id }).lean();

  return {
    ...enriched,
    blood_stock: bloodStock,
  };
}

export async function getSosTopHospitals({ lat, lng, pincode, emergencyType }) {
  // Try 10 km first, expand to 25 km, then 50 km so SOS always tries to find 3 hospitals
  for (const radius of [10, 25, 50]) {
    const res = await searchNearbyHospitals({
      lat,
      lng,
      pincode,
      radius,
      emergencyType: emergencyType || undefined,
      openNow: false,
      logSearch: radius === 10,
    });
    if (res.hospitals.length >= 3 || radius === 50) {
      return {
        center: res.center,
        radiusUsed: radius,
        hospitals: res.hospitals.slice(0, 3),
      };
    }
  }
  return { center: { lat: env.city.lat, lng: env.city.lng }, radiusUsed: 50, hospitals: [] };
}

export async function searchBloodStock({ lat, lng, pincode, radius = 25, group, component = 'whole_blood' }) {
  const coords = await resolveCoordinates({ lat, lng, pincode });
  const maxDistanceMeters = Number(radius) * 1000;

  const rawHospitals = await Hospital.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [coords.lng, coords.lat] },
        distanceField: 'distance_meters',
        maxDistance: maxDistanceMeters,
        spherical: true,
        query: { status: 'approved' },
      },
    },
    { $limit: 50 },
  ]);

  if (!rawHospitals.length) {
    return { center: coords, radius: Number(radius), count: 0, results: [] };
  }

  const hospitalIds = rawHospitals.map((h) => h._id);
  const stockQuery = { hospital_id: { $in: hospitalIds }, units: { $gt: 0 } };
  if (group) stockQuery.group = group;
  if (component) stockQuery.component = component;

  const stocks = await BloodStock.find(stockQuery).lean();
  const stockByHospital = new Map();
  for (const s of stocks) {
    const key = String(s.hospital_id);
    if (!stockByHospital.has(key)) stockByHospital.set(key, []);
    stockByHospital.get(key).push(s);
  }

  const results = [];
  for (const h of rawHospitals) {
    const hStocks = stockByHospital.get(String(h._id));
    if (!hStocks || !hStocks.length) continue;

    const latestStockUpdate = hStocks.reduce((max, s) => {
      const t = s.updated_at ? new Date(s.updated_at).getTime() : 0;
      return t > max ? t : max;
    }, 0);

    results.push({
      _id: h._id,
      slug: h.slug,
      name: h.name,
      type: h.type,
      address: h.address,
      pincode: h.pincode,
      phone: h.phone,
      emergency_phone: h.emergency_phone,
      is_24x7: h.is_24x7,
      trust_score: h.trust_score,
      location: h.location,
      distance_km: Number((h.distance_meters / 1000).toFixed(2)),
      freshness: computeFreshness(latestStockUpdate || null),
      stocks: hStocks,
    });
  }

  return {
    center: { lat: coords.lat, lng: coords.lng, label: coords.label },
    radius: Number(radius),
    count: results.length,
    results,
  };
}

export async function getPublicMeta() {
  const [announcements, schemes, city] = await Promise.all([
    Announcement.find({ active: true }).sort({ createdAt: -1 }).lean(),
    Scheme.find({}).sort({ name: 1 }).lean(),
    City.findOne({ active: true }).lean(),
  ]);
  return { announcements, schemes, city };
}
