import mongoose from 'mongoose';

const hospitalTimingSchema = new mongoose.Schema(
  {
    hospital_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    day: {
      type: String,
      enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      required: true,
    },
    open_time: { type: String, required: true }, // HH:mm
    close_time: { type: String, required: true }, // HH:mm
    is_closed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

hospitalTimingSchema.index({ hospital_id: 1, day: 1 }, { unique: true });

export default mongoose.model('HospitalTiming', hospitalTimingSchema);
