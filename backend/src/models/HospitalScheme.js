import mongoose from 'mongoose';

const hospitalSchemeSchema = new mongoose.Schema(
  {
    hospital_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    scheme_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Scheme', required: true },
  },
  { timestamps: true }
);

hospitalSchemeSchema.index({ hospital_id: 1, scheme_id: 1 }, { unique: true });

export default mongoose.model('HospitalScheme', hospitalSchemeSchema);
