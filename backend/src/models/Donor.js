import mongoose from 'mongoose';
import { BLOOD_GROUPS } from './BloodStock.js';

const donorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    group: { type: String, enum: BLOOD_GROUPS, required: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point', required: true },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    last_donated_at: { type: Date, default: null },
    consent_at: { type: Date, required: true },
    available: { type: Boolean, default: true },
  },
  { timestamps: true }
);

donorSchema.index({ location: '2dsphere' });
donorSchema.index({ group: 1, available: 1 });

export default mongoose.model('Donor', donorSchema);
