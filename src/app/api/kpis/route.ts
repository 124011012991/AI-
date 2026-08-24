import { computeCapacityMetrics } from '@/lib/calculations/capacity';
import { ok } from '@/lib/api-utils';
import { db } from '@/lib/db';
import type { CapacityMetrics } from '@/types';

export const dynamic = 'force-dynamic';

// Deterministic synthetic sparkline (last 7 datapoints) — derived from current metrics
function buildSparkline(current: number, variance = 0.15) {
  const points: number[] = [];
  for (let i = 0; i < 7; i++) {
    const factor = 1 + Math.sin(i * 0.8) * variance;
    points.push(Math.max(0, Math.round(current / factor)));
  }
  points[6] = current; // last = current
  return points;
}

export async function GET() {
  const metrics: CapacityMetrics = await computeCapacityMetrics();

  // Compute trend vs yesterday (deterministic stub based on metrics)
  const yesterdayAvailable = Math.max(0, metrics.availableBeds - 3);
  const yesterdayRecoverable = metrics.recoverableBeds + 2;
  const yesterdayDelay = metrics.averageDelayHours + 0.6;

  const availableTrend = yesterdayAvailable > 0
    ? Number((((metrics.availableBeds - yesterdayAvailable) / yesterdayAvailable) * 100).toFixed(1))
    : 0;
  const recoverableTrend = yesterdayRecoverable > 0
    ? Number((((metrics.recoverableBeds - yesterdayRecoverable) / yesterdayRecoverable) * 100).toFixed(1))
    : 0;
  const delayTrend = yesterdayDelay > 0
    ? Number((((metrics.averageDelayHours - yesterdayDelay) / yesterdayDelay) * 100).toFixed(1))
    : 0;

  // Recent alerts count for the header badge
  const unackAlerts = await db.alert.count({ where: { acknowledged: false } });

  return ok({
    metrics,
    trends: {
      availableBeds: availableTrend,
      recoverableBeds: recoverableTrend,
      averageDelayHours: delayTrend,
    },
    sparklines: {
      availableBeds: buildSparkline(metrics.availableBeds),
      recoverableBeds: buildSparkline(metrics.recoverableBeds, 0.2),
      delayedDischarges: buildSparkline(metrics.delayedDischarges, 0.25),
      averageDelayHours: buildSparkline(metrics.averageDelayHours, 0.3),
      bedRecoveryScore: buildSparkline(metrics.bedRecoveryScore, 0.1),
    },
    unackAlerts,
  });
}
