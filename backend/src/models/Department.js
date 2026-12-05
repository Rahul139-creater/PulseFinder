import mongoose from 'mongoose';

export const EMERGENCY_TYPES = [
  'accident',
  'heart',
  'stroke',
  'delivery',
  'child',
  'burn',
  'breathing',
];

const departmentSchema = new mongoose.Schema(
  {
    hospital_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    name: { type: String, required: true, trim: true },
    emergency_types: [{ type: String, enum: EMERGENCY_TYPES }],
    doctor_on_duty: { type: String, default: '', trim: true },
    updated_at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

departmentSchema.index({ hospital_id: 1 });
departmentSchema.index({ emergency_types: 1 });

export default mongoose.model('Department', departmentSchema);
