import mongoose from 'mongoose';

const syncJobRunSchema = new mongoose.Schema(
  {
    source: { type: String, required: true, trim: true, default: 'osm_overpass' },
    city_name: { type: String, required: true, trim: true },
    state: { type: String, trim: true, default: '' },
    trigger: {
      type: String,
      enum: ['cron', 'manual', 'cli', 'auto_geo'],
      default: 'cron',
    },
    status: {
      type: String,
      enum: ['running', 'completed', 'failed'],
      default: 'running',
    },
    fetched_count: { type: Number, default: 0 },
    inserted_count: { type: Number, default: 0 },
    updated_count: { type: Number, default: 0 },
    skipped_count: { type: Number, default: 0 },
    duration_ms: { type: Number, default: 0 },
    error: { type: String, default: null },
    started_at: { type: Date, default: Date.now },
    finished_at: { type: Date, default: null },
  },
  { timestamps: true }
);

syncJobRunSchema.index({ status: 1, started_at: -1 });
syncJobRunSchema.index({ city_name: 1, started_at: -1 });

export default mongoose.model('SyncJobRun', syncJobRunSchema);
