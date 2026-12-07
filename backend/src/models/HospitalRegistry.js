import mongoose from 'mongoose';

const hospitalRegistrySchema = new mongoose.Schema(
  {
    registration_number: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    hospital_name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['government', 'private', 'trust'],
      default: 'private',
    },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    source: { type: String, default: 'CEA', trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

hospitalRegistrySchema.index({ pincode: 1, active: 1 });

export default mongoose.model('HospitalRegistry', hospitalRegistrySchema);
