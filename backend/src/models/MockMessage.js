import mongoose from 'mongoose';

const mockMessageSchema = new mongoose.Schema(
  {
    channel: { type: String, enum: ['otp', 'sms', 'whatsapp'], required: true },
    to: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    otp_code: { type: String, default: null },
    expires_at: { type: Date, default: null },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

mockMessageSchema.index({ to: 1, channel: 1, createdAt: -1 });

export default mongoose.model('MockMessage', mockMessageSchema);
