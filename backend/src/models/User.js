import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: null },
    password_hash: { type: String, trim: true, default: null },
    role: {
      type: String,
      enum: ['SUPER_ADMIN', 'HOSPITAL_ADMIN', 'HOSPITAL_STAFF', 'PUBLIC_USER'],
      required: true,
    },
    hospital_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      default: null,
    },
    googleId: { type: String, trim: true, default: null },
    isVerified: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, hospital_id: 1 });
userSchema.index({ googleId: 1 }, { sparse: true });

export default mongoose.model('User', userSchema);
