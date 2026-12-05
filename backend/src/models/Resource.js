import mongoose from 'mongoose';

export const RESOURCE_TYPES = [
  'general',
  'icu',
  'nicu',
  'emergency',
  'ventilator',
  'oxygen',
];

const resourceSchema = new mongoose.Schema(
  {
    hospital_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    type: { type: String, enum: RESOURCE_TYPES, required: true },
    total: { type: Number, required: true, min: 0, default: 0 },
    available: { type: Number, required: true, min: 0, default: 0 },
    updated_at: { type: Date, default: Date.now },
    updated_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

resourceSchema.index({ hospital_id: 1, type: 1 }, { unique: true });
resourceSchema.index({ type: 1, available: 1 });

export default mongoose.model('Resource', resourceSchema);
