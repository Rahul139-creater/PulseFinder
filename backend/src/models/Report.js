import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    hospital_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    reason: {
      type: String,
      enum: ['no_beds_available', 'wrong_phone', 'closed', 'wrong_blood_stock', 'other'],
      required: true,
    },
    note: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['open', 'verified', 'dismissed'],
      default: 'open',
    },
    resolved_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

reportSchema.index({ hospital_id: 1, status: 1 });
reportSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Report', reportSchema);
