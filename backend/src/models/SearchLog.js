import mongoose from 'mongoose';

const searchLogSchema = new mongoose.Schema(
  {
    city_id: { type: mongoose.Schema.Types.ObjectId, ref: 'City', default: null },
    emergency_type: { type: String, default: null },
    resource_type: { type: String, default: null },
    radius: { type: Number, default: 10 },
    result_count: { type: Number, required: true, default: 0 },
    area_label: { type: String, default: 'Delhi' },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [77.209, 28.6139] },
    },
    created_at: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

searchLogSchema.index({ created_at: -1 });
searchLogSchema.index({ result_count: 1, resource_type: 1 });

export default mongoose.model('SearchLog', searchLogSchema);
