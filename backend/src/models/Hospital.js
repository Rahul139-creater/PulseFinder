import mongoose from 'mongoose';

const hospitalSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['government', 'private', 'trust'],
      required: true,
    },
    city_id: { type: mongoose.Schema.Types.ObjectId, ref: 'City', required: true },
    address: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point', required: true },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
    },
    phone: { type: String, required: true, trim: true },
    emergency_phone: { type: String, required: true, trim: true },
    is_24x7: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'suspended'],
      default: 'pending',
    },
    trust_score: { type: Number, default: 100, min: 0, max: 100 },
    external_source: { type: String, trim: true, default: null },
    external_id: { type: String, trim: true, default: null },
    last_synced_at: { type: Date, default: null },
    registration_number: { type: String, trim: true, uppercase: true, default: null },
    submitted_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verification_doc: {
      file_name: { type: String, default: null },
      mime_type: { type: String, default: null },
      size_bytes: { type: Number, default: 0 },
      data_url: { type: String, default: null },
      verified_checks: { type: [String], default: [] },
    },
  },
  { timestamps: true }
);

hospitalSchema.index({ location: '2dsphere' });
hospitalSchema.index({ city_id: 1, status: 1 });
hospitalSchema.index({ pincode: 1, status: 1 });
hospitalSchema.index(
  { registration_number: 1 },
  {
    unique: true,
    partialFilterExpression: {
      registration_number: { $type: 'string' },
    },
  }
);
hospitalSchema.index(
  { external_source: 1, external_id: 1 },
  {
    unique: true,
    partialFilterExpression: {
      external_source: { $type: 'string' },
      external_id: { $type: 'string' },
    },
  }
);

export default mongoose.model('Hospital', hospitalSchema);
