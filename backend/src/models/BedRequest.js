import mongoose from 'mongoose';
import { RESOURCE_TYPES } from './Resource.js';

const bedRequestSchema = new mongoose.Schema(
  {
    hospital_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    resource_type: { type: String, enum: RESOURCE_TYPES, required: true },
    patient_name: { type: String, default: '', trim: true },
    patient_email: { type: String, default: '', trim: true, lowercase: true },
    patient_phone: { type: String, required: true, trim: true },
    eta_min: { type: Number, min: 1, max: 180, default: 15 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'expired', 'arrived', 'cancelled'],
      default: 'pending',
    },
    respond_by: { type: Date, required: true }, // 5 min window for hospital to respond
    expires_at: { type: Date, default: null }, // 30 min hold expiry after acceptance
    tracking_code: { type: String, required: true, unique: true, trim: true },
    note: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

bedRequestSchema.index({ hospital_id: 1, status: 1 });
bedRequestSchema.index({ status: 1, expires_at: 1 });
bedRequestSchema.index({ status: 1, respond_by: 1 });

export default mongoose.model('BedRequest', bedRequestSchema);
