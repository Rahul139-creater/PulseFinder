import mongoose from 'mongoose';

const citySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    center: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [77.209, 28.6139] }, // [lng, lat]
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

citySchema.index({ name: 1, state: 1 }, { unique: true });

export default mongoose.model('City', citySchema);
