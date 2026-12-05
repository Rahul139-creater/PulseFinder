import mongoose from 'mongoose';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const BLOOD_COMPONENTS = ['whole_blood', 'packed_rbc', 'plasma', 'platelets'];

const bloodStockSchema = new mongoose.Schema(
  {
    hospital_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    group: { type: String, enum: BLOOD_GROUPS, required: true },
    component: { type: String, enum: BLOOD_COMPONENTS, default: 'whole_blood', required: true },
    units: { type: Number, required: true, min: 0, default: 0 },
    updated_at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

bloodStockSchema.index({ hospital_id: 1, group: 1, component: 1 }, { unique: true });
bloodStockSchema.index({ group: 1, component: 1, units: 1 });

export default mongoose.model('BloodStock', bloodStockSchema);
