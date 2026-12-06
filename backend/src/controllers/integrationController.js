import { z } from 'zod';
import {
  Hospital,
  HospitalIntegration,
  SyncJobRun,
  City,
  BLOOD_GROUPS,
  BLOOD_COMPONENTS,
} from '../models/index.js';
import {
  generateHospitalApiKey,
  verifyHospitalApiKey,
  processHospitalLivePush,
} from '../services/integrationService.js';
import {
  syncCityHospitals,
  syncAllActiveCities,
} from '../services/hospitalSyncService.js';
import { logAudit } from '../services/auditService.js';

const resourceEntrySchema = z.object({
  total: z.number().int().min(0).max(5000).optional(),
  available: z.number().int().min(0).max(5000).optional(),
  delta: z.number().int().min(-500).max(500).optional(),
});

const hmsPushSchema = z.object({
  resources: z
    .object({
      general: resourceEntrySchema.optional(),
      icu: resourceEntrySchema.optional(),
      nicu: resourceEntrySchema.optional(),
      emergency: resourceEntrySchema.optional(),
      ventilator: resourceEntrySchema.optional(),
      oxygen: resourceEntrySchema.optional(),
    })
    .optional(),
  bloodStock: z
    .array(
      z.object({
        group: z.enum(BLOOD_GROUPS),
        component: z.enum(BLOOD_COMPONENTS),
        units: z.number().int().min(0).max(2000),
      })
    )
    .max(50)
    .optional(),
  confirmAll: z.boolean().optional(),
});

const superSyncRunSchema = z.object({
  cityName: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().min(2).max(80).optional(),
  limit: z.coerce.number().int().min(5).max(300).default(100),
  radiusKm: z.coerce.number().min(2).max(60).default(25),
});

function extractApiKey(req) {
  const headerKey = req.headers['x-api-key'];
  if (headerKey) return String(headerKey).trim();
  const auth = String(req.headers.authorization || '');
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

export async function hmsPushSyncHandler(req, res, next) {
  try {
    const rawKey = extractApiKey(req);
    const verified = await verifyHospitalApiKey(rawKey);
    if (!verified) {
      return res.status(401).json({ error: 'Invalid or disabled hospital API key' });
    }

    const parsed = hmsPushSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid HMS sync payload',
        details: parsed.error.flatten(),
      });
    }

    const { resources, bloodStock, confirmAll } = parsed.data;
    if (!resources && !bloodStock?.length && !confirmAll) {
      return res.status(400).json({
        error: 'Provide at least one of resources, bloodStock, or confirmAll: true',
      });
    }

    const result = await processHospitalLivePush({
      integration: verified.integration,
      hospital: verified.hospital,
      payload: parsed.data,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getHospitalIntegrationHandler(req, res, next) {
  try {
    const integration = await HospitalIntegration.findOne({
      hospital_id: req.user.hospital_id,
    })
      .select('-api_key_hash')
      .lean();

    res.json({ integration: integration || null });
  } catch (err) {
    next(err);
  }
}

export async function rotateHospitalApiKeyHandler(req, res, next) {
  try {
    const { apiKey, integration } = await generateHospitalApiKey({
      hospitalId: req.user.hospital_id,
      actorId: req.user._id,
    });

    await logAudit({
      actorId: req.user._id,
      action: 'hospital.integration.key_rotated',
      entity: 'HospitalIntegration',
      entityId: integration._id,
      after: { key_prefix: integration.key_prefix },
    });

    res.status(201).json({
      ok: true,
      apiKey,
      integration: {
        _id: integration._id,
        key_prefix: integration.key_prefix,
        enabled: integration.enabled,
        last_push_at: integration.last_push_at,
        push_count: integration.push_count,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleHospitalIntegrationHandler(req, res, next) {
  try {
    const enabled = Boolean(req.body?.enabled);
    const integration = await HospitalIntegration.findOneAndUpdate(
      { hospital_id: req.user.hospital_id },
      { $set: { enabled } },
      { new: true }
    )
      .select('-api_key_hash')
      .lean();

    if (!integration) {
      return res.status(404).json({ error: 'Generate an API key first' });
    }

    res.json({ ok: true, integration });
  } catch (err) {
    next(err);
  }
}

export async function getSuperSyncStatusHandler(_req, res, next) {
  try {
    const [runs, syncedHospitalsCount, activeCitiesCount] = await Promise.all([
      SyncJobRun.find({}).sort({ started_at: -1 }).limit(15).lean(),
      Hospital.countDocuments({ external_source: { $ne: null } }),
      City.countDocuments({ active: true }),
    ]);

    res.json({
      runs,
      syncedHospitalsCount,
      activeCitiesCount,
    });
  } catch (err) {
    next(err);
  }
}

export async function runSuperSyncHandler(req, res, next) {
  try {
    const parsed = superSyncRunSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid sync parameters',
        details: parsed.error.flatten(),
      });
    }

    const { cityName, state, limit, radiusKm } = parsed.data;
    if (cityName) {
      const run = await syncCityHospitals({
        cityName,
        state: state || 'India',
        limit,
        radiusKm,
        trigger: 'manual',
      });
      await logAudit({
        actorId: req.user._id,
        action: 'super.sync.city',
        entity: 'SyncJobRun',
        entityId: run._id,
        after: {
          cityName,
          fetched: run.fetched_count,
          inserted: run.inserted_count,
          updated: run.updated_count,
        },
      });
      return res.json({ ok: true, runs: [run] });
    }

    const results = await syncAllActiveCities({ trigger: 'manual', limitPerCity: limit });
    await logAudit({
      actorId: req.user._id,
      action: 'super.sync.all_cities',
      entity: 'SyncJobRun',
      after: { citiesCount: results.length },
    });
    res.json({ ok: true, results });
  } catch (err) {
    next(err);
  }
}
