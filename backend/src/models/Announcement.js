import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    text_en: { type: String, required: true, trim: true },
    text_hi: { type: String, required: true, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Announcement', announcementSchema);
