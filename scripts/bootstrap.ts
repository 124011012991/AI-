/**
 * Recompute derived analytics from the seeded data:
 *  - Recovery scores for every discharge case
 *  - Capacity predictions (forecast)
 *
 * Run after `bun run scripts/seed.ts`.
 */

import { recomputeAllRecoveryScores, computeForecast } from '../src/lib/calculations';

async function main() {
  console.log('📊 Recomputing recovery scores...');
  const n = await recomputeAllRecoveryScores();
  console.log(`   ✓ Recomputed ${n} recovery scores`);

  console.log('🔮 Recomputing capacity forecast...');
  const points = await computeForecast();
  for (const p of points) {
    console.log(`   h+${p.hourOffset}: available ${p.availableBeds} → ${p.predictedAvailableBeds}, recoverable ${p.recoverableBeds} → ${p.predictedRecoverableBeds}`);
  }

  console.log('✅ Done');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
