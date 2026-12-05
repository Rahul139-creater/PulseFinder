import mongoose from 'mongoose';
import { RESOURCE_TYPES } from './Resource.js';

const referralSchema = new mongoose.Schema(
  {
    from_hospital_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    to_hospital_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    resource_type: { type: String, enum: RESOURCE_TYPES, required: true },
    note: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'completed'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

referralSchema.index({ from_hospital_id: 1, status: 1 });
referralSchema.index({ to_hospital_id: 1, status: 1 });

export default mongoose.model('Referral', referralSchema);
