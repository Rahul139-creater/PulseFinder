import mongoose from 'mongoose';
import { BLOOD_GROUPS, BLOOD_COMPONENTS } from './BloodStock.js';

const bloodRequestSchema = new mongoose.Schema(
  {
    group: { type: String, enum: BLOOD_GROUPS, required: true },
    component: { type: String, enum: BLOOD_COMPONENTS, default: 'whole_blood', required: true },
    units: { type: Number, required: true, min: 1, max: 20 },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point', required: true },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    phone: { type: String, required: true, trim: true },
    hospital_name: { type: String, default: '', trim: true },
    note: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['open', 'matched', 'fulfilled', 'cancelled'],
      default: 'open',
    },
    accepted_by_donor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor', default: null },
    accepted_donor_name: { type: String, default: '' },
    accepted_donor_phone: { type: String, default: '' },
    matched_at: { type: Date, default: null },
    expires_at: { type: Date, default: null },
  },
  { timestamps: true }
);

bloodRequestSchema.index({ location: '2dsphere' });
bloodRequestSchema.index({ group: 1, status: 1 });

export default mongoose.model('BloodRequest', bloodRequestSchema);
