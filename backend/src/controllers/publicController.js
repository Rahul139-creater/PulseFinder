import { z } from 'zod';
import {
  searchNearbyHospitals,
  suggestHospitals,
  getHospitalBySlug,
  getSosTopHospitals,
  searchBloodStock,
  getPublicMeta,
} from '../services/hospitalQueryService.js';
import { EMERGENCY_TYPES, RESOURCE_TYPES, BLOOD_GROUPS, BLOOD_COMPONENTS } from '../models/index.js';

const nearbySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  pincode: z.string().trim().max(10).optional(),
  radius: z.coerce.number().refine((v) => [2, 5, 10, 25, 50].includes(v), {
    message: 'Radius must be 2, 5, 10, 25, or 50 km',
  }).default(10),
  resourceType: z.enum(RESOURCE_TYPES).optional().or(z.literal('')),
  emergencyType: z.enum(EMERGENCY_TYPES).optional().or(z.literal('')),
  type: z.enum(['government', 'private', 'trust']).optional().or(z.literal('')),
  scheme: z.string().trim().optional(),
  openNow: z.enum(['true', 'false']).optional(),
  is24x7: z.enum(['true', 'false']).optional(),
  q: z.string().trim().max(100).optional(),
});

const sosSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  pincode: z.string().trim().max(10).optional(),
  emergencyType: z.enum(EMERGENCY_TYPES).optional().or(z.literal('')),
});

const bloodSearchSchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  pincode: z.string().trim().max(10).optional(),
  radius: z.coerce.number().refine((v) => [2, 5, 10, 25, 50].includes(v)).default(25),
  group: z.enum(BLOOD_GROUPS).optional().or(z.literal('')),
  component: z.enum(BLOOD_COMPONENTS).optional().or(z.literal('')),
});

export async function getNearbyHospitalsHandler(req, res, next) {
  try {
    const parsed = nearbySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid search parameters', details: parsed.error.flatten() });
    }
    const data = await searchNearbyHospitals(parsed.data);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getHospitalDetailHandler(req, res, next) {
  try {
    const hospital = await getHospitalBySlug(req.params.slug);
    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }
    res.json({ hospital });
  } catch (err) {
    next(err);
  }
}

export async function postSosHandler(req, res, next) {
  try {
    const parsed = sosSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid SOS payload', details: parsed.error.flatten() });
    }
    const data = await getSosTopHospitals(parsed.data);
    res.json({
      ...data,
      notice: 'Please call before leaving',
    });
  } catch (err) {
    next(err);
  }
}

export async function getBloodSearchHandler(req, res, next) {
  try {
    const parsed = bloodSearchSchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid blood search parameters', details: parsed.error.flatten() });
    }
    const data = await searchBloodStock(parsed.data);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getPublicMetaHandler(_req, res, next) {
  try {
    const data = await getPublicMeta();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function getSuggestHospitalsHandler(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    const suggestions = await suggestHospitals(q);
    res.json({ suggestions });
  } catch (err) {
    next(err);
  }
}
