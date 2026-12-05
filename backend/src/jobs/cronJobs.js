import cron from 'node-cron';
import { expireOverdueRequests } from '../services/bedHoldService.js';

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
    } catch (err) {
      console.error('[Cron] Error expiring bed requests:', err.message);
    }
  });
}
