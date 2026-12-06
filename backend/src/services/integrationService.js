import crypto from 'crypto';
import {
  Hospital,
  HospitalIntegration,
  Resource,
  BloodStock,
  RESOURCE_TYPES,
  BLOOD_GROUPS,
  BLOOD_COMPONENTS,
} from '../models/index.js';
import { computeFreshness } from './hospitalQueryService.js';
import { emitEvent } from '../sockets/socketManager.js';

export function hashApiKey(rawKey) {
  return crypto.createHash('sha256').update(String(rawKey || '')).digest('hex');
}

export async function generateHospitalApiKey({
  hospitalId,
  actorId = null,
  webhookSource = 'hms_push',
}) {
  const rawKey = `pf_hms_${crypto.randomBytes(24).toString('hex')}`;
  const keyHash = hashApiKey(rawKey);
  const keyPrefix = rawKey.slice(0, 15);

  const integration = await HospitalIntegration.findOneAndUpdate(
    { hospital_id: hospitalId },
    {
      $set: {
        api_key_hash: keyHash,
        key_prefix: keyPrefix,
        webhook_source: webhookSource,
        enabled: true,
        created_by: actorId,
      },
    },
    { upsert: true, new: true }
  ).lean();

  return { apiKey: rawKey, integration };
}

export async function verifyHospitalApiKey(rawKey) {
  if (!rawKey || typeof rawKey !== 'string') return null;
  const keyHash = hashApiKey(rawKey.trim());
  const integration = await HospitalIntegration.findOne({
    api_key_hash: keyHash,
    enabled: true,
  }).lean();
  if (!integration) return null;

  const hospital = await Hospital.findById(integration.hospital_id)
    .select('_id name slug status')
    .lean();
  if (!hospital || hospital.status === 'suspended') return null;

  return { integration, hospital };
}

export async function processHospitalLivePush({ integration, hospital, payload }) {
  const now = new Date();
  const hospitalId = hospital._id;
  let updatedResources = 0;
  let updatedBlood = 0;

  if (payload.resources && typeof payload.resources === 'object') {
    const existingResources = await Resource.find({ hospital_id: hospitalId }).lean();
    const byType = new Map(existingResources.map((r) => [r.type, r]));
    const resourceOps = [];

    for (const [type, patch] of Object.entries(payload.resources)) {
      if (!RESOURCE_TYPES.includes(type) || !patch || typeof patch !== 'object') continue;
      const current = byType.get(type) || { total: 0, available: 0 };
      const nextTotal =
        patch.total !== undefined ? Math.max(0, Math.floor(Number(patch.total))) : current.total;
      let nextAvailable =
        patch.available !== undefined
          ? Math.floor(Number(patch.available))
          : patch.delta !== undefined
          ? current.available + Math.floor(Number(patch.delta))
          : current.available;
      nextAvailable = Math.max(0, Math.min(nextTotal, nextAvailable));

      resourceOps.push({
        updateOne: {
          filter: { hospital_id: hospitalId, type },
          update: {
            $set: {
              total: nextTotal,
              available: nextAvailable,
              updated_at: now,
            },
          },
          upsert: true,
        },
      });
    }

    if (resourceOps.length > 0) {
      await Resource.bulkWrite(resourceOps, { ordered: false });
      updatedResources = resourceOps.length;
    }
  } else if (payload.confirmAll) {
    const res = await Resource.updateMany(
      { hospital_id: hospitalId },
      { $set: { updated_at: now } }
    );
    updatedResources = res.modifiedCount || 0;
  }

  if (Array.isArray(payload.bloodStock) && payload.bloodStock.length > 0) {
    const bloodOps = [];
    for (const item of payload.bloodStock) {
      if (
        !item ||
        !BLOOD_GROUPS.includes(item.group) ||
        !BLOOD_COMPONENTS.includes(item.component)
      ) {
        continue;
      }
      const units = Math.max(0, Math.floor(Number(item.units) || 0));
      bloodOps.push({
        updateOne: {
          filter: {
            hospital_id: hospitalId,
            group: item.group,
            component: item.component,
          },
          update: { $set: { units, updated_at: now } },
          upsert: true,
        },
      });
    }
    if (bloodOps.length > 0) {
      await BloodStock.bulkWrite(bloodOps, { ordered: false });
      updatedBlood = bloodOps.length;
    }
  }

  await HospitalIntegration.updateOne(
    { _id: integration._id },
    { $set: { last_push_at: now }, $inc: { push_count: 1 } }
  );

  const freshness = computeFreshness(now);

  if (updatedResources > 0 || payload.confirmAll) {
    emitEvent('resource:updated', {
      hospitalId: String(hospitalId),
      slug: hospital.slug,
      syncedVia: 'hms_webhook',
      updated_at: now,
      freshness,
    });
  }

  if (updatedBlood > 0) {
    emitEvent('blood:updated', {
      hospitalId: String(hospitalId),
      slug: hospital.slug,
      syncedVia: 'hms_webhook',
      updated_at: now,
    });
  }

  return {
    ok: true,
    hospitalId: String(hospitalId),
    slug: hospital.slug,
    updatedResources,
    updatedBlood,
    updated_at: now,
    freshness,
  };
}
