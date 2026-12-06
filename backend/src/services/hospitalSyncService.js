import {
  City,
  Hospital,
  HospitalTiming,
  Department,
  Resource,
  MockMessage,
  SyncJobRun,
  RESOURCE_TYPES,
} from '../models/index.js';
import { env } from '../config/env.js';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const INDIA_MAJOR_CITIES = [
  { name: 'Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209 },
  { name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
  { name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { name: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
  { name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  { name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { name: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  { name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { name: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { name: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  { name: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
  { name: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673 },
  { name: 'Gurugram', state: 'Haryana', lat: 28.4595, lng: 77.0266 },
  { name: 'Noida', state: 'Uttar Pradesh', lat: 28.5355, lng: 77.391 },
];

const geoTileSyncedAt = new Map();
const geoTileInFlight = new Map();
const pincodeGeoCache = new Map();

export function getGeoTileKey(lat, lng) {
  return `${Number(lat).toFixed(1)}:${Number(lng).toFixed(1)}`;
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function inferHospitalType(tags = {}) {
  const combined = `${tags['operator:type'] || ''} ${tags.operator || ''} ${tags.name || ''}`.toLowerCase();
  if (
    /\b(government|govt|public|district|civil|civic|aiims|esic|cghs|municipal|mcgm|mcd|railway)\b/.test(
      combined
    )
  ) {
    return 'government';
  }
  if (/\b(trust|charitable|charity|mission|foundation|ngo|red cross)\b/.test(combined)) {
    return 'trust';
  }
  return 'private';
}

export function normalizeOsmElement(el, fallbackCity = 'Delhi') {
  const tags = el?.tags || {};
  const rawName = String(tags.name || tags['name:en'] || '').trim();
  const lat = Number(el?.lat ?? el?.center?.lat);
  const lng = Number(el?.lon ?? el?.center?.lon);

  if (!rawName || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  const addressParts = [
    tags['addr:full'],
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || fallbackCity,
  ]
    .map((v) => String(v || '').trim())
    .filter(Boolean);

  const uniqueParts = [...new Set(addressParts)];
  const address = uniqueParts.join(', ') || fallbackCity;

  const rawPostcode = String(tags['addr:postcode'] || '').replace(/\s+/g, '').slice(0, 10);
  const pincode = rawPostcode || '000000';

  const rawPhone = String(
    tags.phone || tags['contact:phone'] || tags['contact:mobile'] || '108'
  )
    .split(';')[0]
    .trim()
    .slice(0, 20);
  const emergencyPhone = String(tags['emergency:phone'] || rawPhone || '108')
    .split(';')[0]
    .trim()
    .slice(0, 20);

  const openingHours = String(tags.opening_hours || '').toLowerCase();
  const is24x7 =
    openingHours.includes('24/7') || String(tags.emergency || '').toLowerCase() === 'yes';

  const externalId = `${el.type}/${el.id}`;
  const baseSlug = slugify(rawName).slice(0, 56) || 'hospital';
  const slug = `${baseSlug}-${el.type[0]}${el.id}`;

  return {
    external_source: 'osm',
    external_id: externalId,
    slug,
    name: rawName,
    type: inferHospitalType(tags),
    address,
    pincode,
    location: { type: 'Point', coordinates: [lng, lat] },
    phone: rawPhone || '108',
    emergency_phone: emergencyPhone || '108',
    is_24x7: is24x7,
  };
}

async function geocodeCityCenter(cityName, state = 'India') {
  const q = encodeURIComponent(`${cityName}, ${state}, India`);
  const url = `https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'PulseFinder/1.0 (Emergency Hospital Finder)' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return null;
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const lat = Number(rows[0].lat);
  const lng = Number(rows[0].lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export function buildOverpassQuery({ cityName, centerLat, centerLng, radiusMeters = 25000, limit = 150 }) {
  if (Number.isFinite(centerLat) && Number.isFinite(centerLng)) {
    return `
[out:json][timeout:40];
(
  node["amenity"="hospital"](around:${radiusMeters},${centerLat},${centerLng});
  way["amenity"="hospital"](around:${radiusMeters},${centerLat},${centerLng});
  node["healthcare"="hospital"](around:${radiusMeters},${centerLat},${centerLng});
  way["healthcare"="hospital"](around:${radiusMeters},${centerLat},${centerLng});
);
out center tags ${limit};
`.trim();
  }

  const safeCity = String(cityName || 'Delhi').replace(/"/g, '');
  return `
[out:json][timeout:40];
area["name"="${safeCity}"]["boundary"="administrative"]->.searchArea;
(
  node["amenity"="hospital"](area.searchArea);
  way["amenity"="hospital"](area.searchArea);
  node["healthcare"="hospital"](area.searchArea);
  way["healthcare"="hospital"](area.searchArea);
);
out center tags ${limit};
`.trim();
}

async function fetchNominatimHospitalsFallback({
  cityName,
  state = 'India',
  centerLat,
  centerLng,
  radiusKm = 25,
  limit = 40,
}) {
  const results = [];
  const seen = new Set();
  const urls = [];

  if (Number.isFinite(centerLat) && Number.isFinite(centerLng)) {
    const dLat = radiusKm / 111;
    const dLng = radiusKm / (111 * Math.max(0.2, Math.cos((centerLat * Math.PI) / 180)));
    const minLng = (centerLng - dLng).toFixed(4);
    const maxLat = (centerLat + dLat).toFixed(4);
    const maxLng = (centerLng + dLng).toFixed(4);
    const minLat = (centerLat - dLat).toFixed(4);
    urls.push(
      `https://nominatim.openstreetmap.org/search?q=hospital&viewbox=${minLng},${maxLat},${maxLng},${minLat}&bounded=1&format=json&addressdetails=1&limit=${Math.min(limit, 50)}`
    );
  }
  if (cityName) {
    urls.push(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        `hospital in ${cityName}, ${state}, India`
      )}&format=json&addressdetails=1&limit=${Math.min(limit, 40)}`
    );
  }

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'PulseFinder/1.0 (Emergency Hospital Finder)' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;
      const rows = await res.json();
      if (!Array.isArray(rows)) continue;
      for (const row of rows) {
        const lat = Number(row.lat);
        const lng = Number(row.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        const osmType = row.osm_type === 'way' || row.osm_type === 'relation' ? row.osm_type : 'node';
        const osmId = row.osm_id || Math.abs(Math.round(lat * 1e5)) + Math.abs(Math.round(lng * 1e5));
        const rawName =
          row.name ||
          row.namedetails?.name ||
          String(row.display_name || '')
            .split(',')[0]
            .trim();
        if (!rawName) continue;
        const normalized = normalizeOsmElement(
          {
            type: osmType,
            id: osmId,
            lat,
            lon: lng,
            tags: {
              name: rawName,
              'addr:city': row.address?.city || row.address?.town || row.address?.state_district || cityName,
              'addr:suburb': row.address?.suburb || row.address?.neighbourhood || '',
              'addr:street': row.address?.road || '',
              'addr:postcode': row.address?.postcode || '',
            },
          },
          cityName
        );
        if (normalized && !seen.has(normalized.external_id)) {
          seen.add(normalized.external_id);
          results.push(normalized);
        }
      }
      if (results.length >= 10) break;
    } catch {
      // try next fallback URL
    }
  }
  return results;
}

export async function fetchOsmHospitalsForCity({
  cityName,
  state = 'India',
  centerLat,
  centerLng,
  radiusKm = 25,
  limit = 150,
}) {
  let lat = Number.isFinite(Number(centerLat)) ? Number(centerLat) : undefined;
  let lng = Number.isFinite(Number(centerLng)) ? Number(centerLng) : undefined;

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    const geo = await geocodeCityCenter(cityName, state).catch(() => null);
    if (geo) {
      lat = geo.lat;
      lng = geo.lng;
    }
  }

  const query = buildOverpassQuery({
    cityName,
    centerLat: lat,
    centerLng: lng,
    radiusMeters: Math.round(radiusKm * 1000),
    limit,
  });

  let lastErr = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': 'PulseFinder/1.0 (Emergency Hospital Finder)',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) {
        lastErr = new Error(`Overpass API returned HTTP ${res.status}`);
        continue;
      }
      const rawText = await res.text();
      if (!rawText.trim().startsWith('{')) {
        lastErr = new Error(`Overpass API returned non-JSON response from ${endpoint}`);
        continue;
      }
      const data = JSON.parse(rawText);
      const elements = Array.isArray(data?.elements) ? data.elements : [];
      const seen = new Set();
      const hospitals = [];
      for (const el of elements) {
        const normalized = normalizeOsmElement(el, cityName);
        if (!normalized || seen.has(normalized.external_id)) continue;
        seen.add(normalized.external_id);
        hospitals.push(normalized);
      }
      if (hospitals.length > 0) {
        return {
          hospitals,
          center: Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null,
        };
      }
    } catch (err) {
      lastErr = err;
    }
  }

  // Fallback to Nominatim hospital POI search if Overpass mirrors are busy or empty
  const fallbackHospitals = await fetchNominatimHospitalsFallback({
    cityName,
    state,
    centerLat: lat,
    centerLng: lng,
    radiusKm,
    limit,
  });
  if (fallbackHospitals.length > 0) {
    return {
      hospitals: fallbackHospitals,
      center: Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null,
    };
  }

  throw lastErr || new Error('Failed to fetch hospital directory from Overpass API');
}

async function initializeNewHospitalDefaults(hospitalIds, is24x7ById) {
  if (!hospitalIds.length) return;

  const timingDocs = [];
  const deptDocs = [];
  const resourceDocs = [];

  for (const hId of hospitalIds) {
    const is24x7 = is24x7ById.get(String(hId)) ?? true;
    for (const day of DAYS) {
      timingDocs.push({
        hospital_id: hId,
        day,
        open_time: is24x7 ? '00:00' : '08:00',
        close_time: is24x7 ? '23:59' : '21:00',
        is_closed: false,
      });
    }
    deptDocs.push({
      hospital_id: hId,
      name: 'Emergency & Trauma',
      emergency_types: ['accident', 'heart', 'breathing'],
      doctor_on_duty: 'On-call Duty Officer',
      updated_at: new Date(),
    });
    for (const type of RESOURCE_TYPES) {
      resourceDocs.push({
        hospital_id: hId,
        type,
        total: 0,
        available: 0,
        updated_at: new Date(),
      });
    }
  }

  await Promise.all([
    HospitalTiming.insertMany(timingDocs, { ordered: false }).catch(() => {}),
    Department.insertMany(deptDocs, { ordered: false }).catch(() => {}),
    Resource.insertMany(resourceDocs, { ordered: false }).catch(() => {}),
  ]);
}

export async function syncCityHospitals({
  cityName,
  state = 'India',
  centerLat,
  centerLng,
  radiusKm = 25,
  limit = 150,
  defaultApproved = true,
  trigger = 'cron',
}) {
  const cleanCity = String(cityName || env.city.name).trim();
  const cleanState = String(state || env.city.state || 'India').trim();
  const startedAt = Date.now();

  // Distributed lock guard: prevent overlapping sync runs for the same city (90s stale timeout)
  const ninetySecAgo = new Date(Date.now() - 90 * 1000);
  await SyncJobRun.updateMany(
    { city_name: cleanCity, status: 'running', started_at: { $lte: ninetySecAgo } },
    { $set: { status: 'failed', error: 'Stale sync run timed out', finished_at: new Date() } }
  );
  const activeRun = await SyncJobRun.findOne({
    city_name: cleanCity,
    status: 'running',
    started_at: { $gt: ninetySecAgo },
  }).lean();
  if (activeRun) {
    const err = new Error(`Hospital sync already running for ${cleanCity}`);
    err.status = 409;
    throw err;
  }

  const jobRun = await SyncJobRun.create({
    source: 'osm_overpass',
    city_name: cleanCity,
    state: cleanState,
    trigger,
    status: 'running',
    started_at: new Date(startedAt),
  });

  try {
    let cityDoc = await City.findOne({ name: cleanCity, state: cleanState });
    const fetchLat = Number.isFinite(Number(centerLat))
      ? Number(centerLat)
      : cityDoc?.center?.coordinates?.[1];
    const fetchLng = Number.isFinite(Number(centerLng))
      ? Number(centerLng)
      : cityDoc?.center?.coordinates?.[0];

    const { hospitals, center } = await fetchOsmHospitalsForCity({
      cityName: cleanCity,
      state: cleanState,
      centerLat: fetchLat,
      centerLng: fetchLng,
      radiusKm,
      limit,
    });

    if (!cityDoc) {
      const lng = center?.lng ?? env.city.lng;
      const lat = center?.lat ?? env.city.lat;
      cityDoc = await City.findOneAndUpdate(
        { name: cleanCity, state: cleanState },
        {
          $setOnInsert: {
            name: cleanCity,
            state: cleanState,
            center: { type: 'Point', coordinates: [lng, lat] },
            active: true,
          },
        },
        { upsert: true, new: true }
      );
    }

    if (hospitals.length === 0) {
      jobRun.status = 'completed';
      jobRun.fetched_count = 0;
      jobRun.duration_ms = Date.now() - startedAt;
      jobRun.finished_at = new Date();
      await jobRun.save();
      return jobRun.toObject();
    }

    const now = new Date();
    const externalIds = hospitals.map((h) => h.external_id);
    const existingDocs = await Hospital.find({
      external_source: 'osm',
      external_id: { $in: externalIds },
    })
      .select('_id external_id')
      .lean();
    const existingSet = new Set(existingDocs.map((d) => d.external_id));

    const ops = hospitals.map((h) => ({
      updateOne: {
        filter: { external_source: 'osm', external_id: h.external_id },
        update: {
          $set: {
            name: h.name,
            type: h.type,
            city_id: cityDoc._id,
            address: h.address,
            pincode: h.pincode,
            location: h.location,
            phone: h.phone,
            emergency_phone: h.emergency_phone,
            is_24x7: h.is_24x7,
            last_synced_at: now,
          },
          $setOnInsert: {
            external_source: 'osm',
            external_id: h.external_id,
            slug: h.slug,
            status: defaultApproved ? 'approved' : 'pending',
            trust_score: 90,
          },
        },
        upsert: true,
      },
    }));

    const bulkRes = await Hospital.bulkWrite(ops, { ordered: false });
    const upsertedIds = Object.values(bulkRes.upsertedIds || {});

    if (upsertedIds.length > 0) {
      const newHospitals = await Hospital.find({ _id: { $in: upsertedIds } })
        .select('_id is_24x7')
        .lean();
      const is24x7ById = new Map(newHospitals.map((h) => [String(h._id), h.is_24x7]));
      await initializeNewHospitalDefaults(upsertedIds, is24x7ById);
    }

    jobRun.status = 'completed';
    jobRun.fetched_count = hospitals.length;
    jobRun.inserted_count = bulkRes.upsertedCount || upsertedIds.length;
    jobRun.updated_count = Math.max(0, existingSet.size);
    jobRun.skipped_count = Math.max(0, hospitals.length - jobRun.inserted_count - jobRun.updated_count);
    jobRun.duration_ms = Date.now() - startedAt;
    jobRun.finished_at = new Date();
    await jobRun.save();

    return jobRun.toObject();
  } catch (err) {
    jobRun.status = 'failed';
    jobRun.error = err.message;
    jobRun.duration_ms = Date.now() - startedAt;
    jobRun.finished_at = new Date();
    await jobRun.save();
    throw err;
  }
}

export async function syncAllActiveCities({ trigger = 'cron', limitPerCity = 150 } = {}) {
  const cities = await City.find({ active: true }).lean();
  const results = [];

  for (let i = 0; i < cities.length; i++) {
    const city = cities[i];
    try {
      const run = await syncCityHospitals({
        cityName: city.name,
        state: city.state,
        centerLat: city.center?.coordinates?.[1],
        centerLng: city.center?.coordinates?.[0],
        limit: limitPerCity,
        trigger,
      });
      results.push({ city: city.name, ok: true, run });
    } catch (err) {
      results.push({ city: city.name, ok: false, error: err.message });
    }
    if (i < cities.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }

  return results;
}

export async function geocodeIndianPincode(pincode) {
  const cleanPin = String(pincode || '').trim();
  if (!/^\d{6}$/.test(cleanPin)) return null;
  if (pincodeGeoCache.has(cleanPin)) return pincodeGeoCache.get(cleanPin);

  try {
    const url = `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(
      cleanPin
    )}&country=India&format=json&limit=1`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'PulseFinder/1.0 (Emergency Hospital Finder)' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const lat = Number(rows[0].lat);
    const lng = Number(rows[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const result = { lat, lng, label: `Pincode ${cleanPin}` };
    if (pincodeGeoCache.size > 1000) pincodeGeoCache.clear();
    pincodeGeoCache.set(cleanPin, result);
    return result;
  } catch {
    return null;
  }
}

export async function reverseGeocodeCity(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&format=json&zoom=10`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'PulseFinder/1.0 (Emergency Hospital Finder)' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address || {};
    const cityName =
      addr.city || addr.town || addr.village || addr.state_district || addr.county || '';
    const state = addr.state || 'India';
    if (!cityName) return null;
    return { cityName: String(cityName).trim(), state: String(state).trim() };
  } catch {
    return null;
  }
}

export async function ensureNearbyHospitalsDiscovered({
  lat,
  lng,
  radiusKm = 25,
  minHospitals = 3,
} = {}) {
  if (env.nodeEnv === 'test' || !env.sync.autoSyncEnabled) {
    return { triggered: false, reason: 'disabled' };
  }
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
    return { triggered: false, reason: 'invalid_coords' };
  }

  const numLat = Number(lat);
  const numLng = Number(lng);
  const checkRadiusKm = Math.max(10, Math.min(Number(radiusKm) || 25, 35));

  const existingCount = await Hospital.countDocuments({
    status: 'approved',
    location: {
      $geoWithin: {
        $centerSphere: [[numLng, numLat], checkRadiusKm / 6378.1],
      },
    },
  });

  if (existingCount >= minHospitals) {
    return { triggered: false, existingCount };
  }

  const tileKey = getGeoTileKey(numLat, numLng);
  const lastSynced = geoTileSyncedAt.get(tileKey);
  const twentyFourHours = 24 * 60 * 60 * 1000;
  if (lastSynced && Date.now() - lastSynced < twentyFourHours) {
    return { triggered: false, reason: 'cooldown' };
  }

  if (geoTileInFlight.has(tileKey)) {
    try {
      await Promise.race([
        geoTileInFlight.get(tileKey),
        new Promise((resolve) => setTimeout(resolve, 10000)),
      ]);
      return { triggered: true, joinedInFlight: true };
    } catch {
      return { triggered: false, reason: 'in_flight_failed' };
    }
  }

  const task = (async () => {
    try {
      const geo = await reverseGeocodeCity(numLat, numLng);
      const cityName = geo?.cityName || `Area ${numLat.toFixed(2)}, ${numLng.toFixed(2)}`;
      const state = geo?.state || 'India';

      const run = await syncCityHospitals({
        cityName,
        state,
        centerLat: numLat,
        centerLng: numLng,
        radiusKm: checkRadiusKm,
        limit: 60,
        defaultApproved: true,
        trigger: 'auto_geo',
      });
      if ((run?.inserted_count || 0) > 0 || (run?.updated_count || 0) > 0) {
        geoTileSyncedAt.set(tileKey, Date.now());
      } else {
        // Short 2-min cooldown if 0 hospitals were returned so user can retry
        geoTileSyncedAt.set(tileKey, Date.now() - twentyFourHours + 2 * 60 * 1000);
      }
      if (geoTileSyncedAt.size > 2000) geoTileSyncedAt.clear();
      return run;
    } catch (err) {
      // Back off 30 minutes on failure so transient Overpass errors don't block searches
      geoTileSyncedAt.set(tileKey, Date.now() - twentyFourHours + 30 * 60 * 1000);
      console.warn('[AutoGeoSync] Failed for tile', tileKey, err.message);
      return null;
    } finally {
      geoTileInFlight.delete(tileKey);
    }
  })();

  geoTileInFlight.set(tileKey, task);

  // Wait up to 20 seconds so first-time visitors immediately see newly discovered hospitals
  await Promise.race([task, new Promise((resolve) => setTimeout(resolve, 20000))]);
  return { triggered: true };
}

export async function bootstrapMajorIndianCities({ maxCitiesPerRun = 2 } = {}) {
  const existingCities = await City.find({}).select('name').lean();
  const existingNames = new Set(existingCities.map((c) => c.name.toLowerCase()));
  const missing = INDIA_MAJOR_CITIES.filter((c) => !existingNames.has(c.name.toLowerCase()));
  const batch = missing.slice(0, maxCitiesPerRun);

  const results = [];
  for (let i = 0; i < batch.length; i++) {
    const c = batch[i];
    try {
      const run = await syncCityHospitals({
        cityName: c.name,
        state: c.state,
        centerLat: c.lat,
        centerLng: c.lng,
        radiusKm: 25,
        limit: 80,
        defaultApproved: true,
        trigger: 'cron',
      });
      results.push({ city: c.name, ok: true, inserted: run.inserted_count });
    } catch (err) {
      results.push({ city: c.name, ok: false, error: err.message });
    }
    if (i < batch.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
  return results;
}

export async function checkStaleHospitalResources({
  staleHours = env.sync.staleHoursThreshold,
} = {}) {
  const cutoff = new Date(Date.now() - staleHours * 60 * 60 * 1000);
  const recentReminderCutoff = new Date(Date.now() - 12 * 60 * 60 * 1000);

  const staleAgg = await Resource.aggregate([
    { $group: { _id: '$hospital_id', latestUpdate: { $max: '$updated_at' } } },
    { $match: { latestUpdate: { $lt: cutoff } } },
  ]);

  if (staleAgg.length === 0) return { staleCount: 0, remindedCount: 0 };

  const staleIds = staleAgg.map((row) => row._id);
  const approvedHospitals = await Hospital.find({
    _id: { $in: staleIds },
    status: 'approved',
  })
    .select('_id name slug')
    .lean();

  let remindedCount = 0;
  for (const hosp of approvedHospitals) {
    const target = `hospital:${hosp.slug}`;
    const alreadyReminded = await MockMessage.findOne({
      to: target,
      channel: 'email',
      createdAt: { $gt: recentReminderCutoff },
    }).lean();

    if (!alreadyReminded) {
      await MockMessage.create({
        channel: 'email',
        to: target,
        body: `[Stale Alert] ${hosp.name}: Bed & resource counts have not been updated in over ${staleHours} hours. Please confirm availability in Hospital Portal or sync via HMS webhook.`,
        verified: true,
      });
      remindedCount += 1;
    }
  }

  return { staleCount: approvedHospitals.length, remindedCount };
}
