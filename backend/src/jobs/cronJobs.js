import cron from 'node-cron';
import { expireOverdueRequests } from '../services/bedHoldService.js';
import { BloodRequest } from '../models/index.js';
import {
  syncAllActiveCities,
  bootstrapMajorIndianCities,
  checkStaleHospitalResources,
} from '../services/hospitalSyncService.js';
import { env } from '../config/env.js';

let started = false;

export function startCronJobs() {
  if (started) return;
  started = true;

  // Every minute: expire overdue pending (5m) and accepted (30m) bed holds
  cron.schedule('* * * * *', async () => {
    try {
      const res = await expireOverdueRequests();
      if (res.expiredPending || res.expiredAccepted) {
        console.log(
          `[Cron] Expired bed requests: pending=${res.expiredPending}, accepted=${res.expiredAccepted}`
        );
      }
      // Silently archive matched blood requests older than 24 hours
      await BloodRequest.updateMany(
        { status: 'matched', expires_at: { $lt: new Date() } },
        { $set: { status: 'fulfilled' } }
      );
    } catch (err) {
      console.error('[Cron] Error expiring bed requests:', err.message);
    }
  });

  // Automated directory sync across all active cities (default: daily at 03:00 AM)
  if (env.sync.autoSyncEnabled && cron.validate(env.sync.hospitalSyncCron)) {
    cron.schedule(env.sync.hospitalSyncCron, async () => {
      try {
        console.log('[Cron] Starting scheduled OpenStreetMap hospital directory sync...');
        const results = await syncAllActiveCities({ trigger: 'cron', limitPerCity: 150 });
        console.log(
          '[Cron] Hospital directory sync finished:',
          JSON.stringify(results.map((r) => ({ city: r.city, ok: r.ok })))
        );
      } catch (err) {
        console.error('[Cron] Hospital directory sync error:', err.message);
      }
    });

    // Gradually auto-bootstrap major Indian cities in the background (every 6 hours)
    cron.schedule('0 */6 * * *', async () => {
      try {
        const res = await bootstrapMajorIndianCities({ maxCitiesPerRun: 2 });
        if (res.length > 0) {
          console.log('[Cron] Auto-bootstrapped Indian cities:', JSON.stringify(res));
        }
      } catch (err) {
        console.error('[Cron] City bootstrap error:', err.message);
      }
    });

    // Non-blocking warm-up 15s after server start for missing major cities (2 cities max)
    if (env.nodeEnv !== 'test') {
      setTimeout(() => {
        bootstrapMajorIndianCities({ maxCitiesPerRun: 2 }).catch((err) =>
          console.warn('[Bootstrap] Background city warm-up skipped:', err.message)
        );
      }, 15000).unref();
    }
  }

  // Automated stale resource detection & reminder queue (default: every 2 hours)
  if (cron.validate(env.sync.staleCheckCron)) {
    cron.schedule(env.sync.staleCheckCron, async () => {
      try {
        const res = await checkStaleHospitalResources();
        if (res.remindedCount > 0) {
          console.log(
            `[Cron] Stale check: ${res.staleCount} stale hospitals, ${res.remindedCount} reminders queued`
          );
        }
      } catch (err) {
        console.error('[Cron] Stale hospital check error:', err.message);
      }
    });
  }
}
