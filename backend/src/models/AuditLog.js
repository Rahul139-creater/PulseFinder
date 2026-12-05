import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true, trim: true },
    entity: { type: String, required: true, trim: true },
    entity_id: { type: String, required: true, trim: true },
    before: { type: mongoose.Schema.Types.Mixed, default: null },
    after: { type: mongoose.Schema.Types.Mixed, default: null },
    created_at: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

auditLogSchema.index({ created_at: -1 });
auditLogSchema.index({ actor_id: 1 });
auditLogSchema.index({ entity: 1, entity_id: 1 });

export default mongoose.model('AuditLog', auditLogSchema);
