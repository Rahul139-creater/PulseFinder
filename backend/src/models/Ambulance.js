import mongoose from 'mongoose';

const ambulanceSchema = new mongoose.Schema(
  {
    hospital_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    vehicle_number: { type: String, default: '', trim: true },
    driver_name: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['available', 'dispatched', 'en_route', 'arrived', 'offline'],
      default: 'available',
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point', required: true },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    target_location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: null },
    },
  },
  { timestamps: true }
);

ambulanceSchema.index({ location: '2dsphere' });
ambulanceSchema.index({ hospital_id: 1, status: 1 });

export default mongoose.model('Ambulance', ambulanceSchema);
