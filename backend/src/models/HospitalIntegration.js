import mongoose from 'mongoose';

const hospitalIntegrationSchema = new mongoose.Schema(
  {
    hospital_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      unique: true,
    },
    api_key_hash: { type: String, required: true },
    key_prefix: { type: String, required: true, trim: true },
    webhook_source: { type: String, trim: true, default: 'hms_push' },
    enabled: { type: Boolean, default: true },
    last_push_at: { type: Date, default: null },
    push_count: { type: Number, default: 0, min: 0 },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

hospitalIntegrationSchema.index({ api_key_hash: 1 }, { unique: true });

export default mongoose.model('HospitalIntegration', hospitalIntegrationSchema);
