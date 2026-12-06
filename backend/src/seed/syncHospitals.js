import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Hospital } from '../models/index.js';
import { syncCityHospitals, syncAllActiveCities } from '../services/hospitalSyncService.js';

async function main() {
  const [, , cityArg, stateArg, limitArg] = process.argv;

  await connectDB();
  await Hospital.syncIndexes();

  if (cityArg && cityArg !== '--all') {
    const cityName = cityArg.trim();
    const state = (stateArg || env.city.state || 'India').trim();
    const limit = Number(limitArg) || 100;

    console.log(`[Sync CLI] Fetching live hospitals for "${cityName}, ${state}" (limit=${limit})...`);
    const run = await syncCityHospitals({
      cityName,
      state,
      limit,
      trigger: 'cli',
    });
    console.log('[Sync CLI] Completed:', {
      city: run.city_name,
      fetched: run.fetched_count,
      inserted: run.inserted_count,
      updated: run.updated_count,
      duration_ms: run.duration_ms,
    });
  } else {
    console.log('[Sync CLI] Syncing all active cities...');
    const results = await syncAllActiveCities({ trigger: 'cli', limitPerCity: 100 });
    console.log('[Sync CLI] Results:', JSON.stringify(results, null, 2));
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('[Sync CLI] Error:', err);
  process.exit(1);
});
