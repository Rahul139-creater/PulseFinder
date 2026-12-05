import { AuditLog } from '../models/index.js';

export async function logAudit({ actorId, action, entity, entityId, before = null, after = null }) {
  try {
    await AuditLog.create({
      actor_id: actorId,
      action,
      entity,
      entity_id: String(entityId),
      before,
      after,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit:', err.message);
  }
}
