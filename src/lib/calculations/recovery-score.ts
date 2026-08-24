/**
 * Recovery Score calculation.
 *
 * For a given DischargeCase, computes a 0-100 score representing how much
 * "operational priority" the case deserves for bed recovery.
 *
 * Higher score = higher priority = more beds/minutes recoverable by clearing.
 *
 * Factors (each 0-25 points, capped at 100):
 *  1. Delay duration          (longer = higher)
 *  2. Unresolved checkpoints  (more pending = higher)
 *  3. Bed type priority       (ICU > PRIVATE > WARD > GENERAL)
 *  4. Department bed demand   (higher demand = higher)
 *  5. Estimated resolution    (quick resolution = higher — quick wins)
 *  6. Bottleneck severity     (highest checkpoint severity)
 *
 * Tier: ≥85 CRITICAL · 70-84 HIGH · 50-69 MEDIUM · <50 LOW
 *
 * Side effect: persists/upserts a RecoveryScore record in the DB.
 */

import { db } from '@/lib/db';
import type { RecoveryScoreResult, Tier, ScoreFactor, BedType } from '@/types';

const BED_TYPE_PRIORITY: Record<BedType, number> = {
  ICU: 25,
  PRIVATE: 18,
  WARD: 12,
  GENERAL: 8,
};

function tierFromScore(score: number): Tier {
  if (score >= 85) return 'CRITICAL';
  if (score >= 70) return 'HIGH';
  if (score >= 50) return 'MEDIUM';
  return 'LOW';
}

export async function calculateRecoveryScore(dischargeCaseId: string): Promise<RecoveryScoreResult | null> {
  const dc = await db.dischargeCase.findUnique({
    where: { id: dischargeCaseId },
    include: {
      checkpoints: true,
      department: true,
      patient: { include: { bed: true } },
    },
  });
  if (!dc) return null;

  // ----- 1. Delay duration -----
  // total delay minutes capped at 360 (6h) → maps to 0-25 points
  const delayMinutes = dc.totalDelayMinutes;
  const delayPoints = Math.min(25, Math.round((delayMinutes / 360) * 25));

  // ----- 2. Unresolved checkpoints -----
  const unresolved = dc.checkpoints.filter((c) => c.status !== 'COMPLETED').length;
  const unresolvedPoints = Math.min(25, unresolved * 5); // 5 pts each, max 25 at 5+ unresolved

  // ----- 3. Bed type priority -----
  const bedType = (dc.patient?.bed?.bedType ?? 'GENERAL') as BedType;
  const bedPoints = BED_TYPE_PRIORITY[bedType] ?? 8;

  // ----- 4. Department bed demand -----
  // bedDemand is 0-100; map to 0-25
  const demandPoints = Math.min(25, Math.round((dc.department.bedDemand / 100) * 25));

  // ----- 5. Estimated resolution (quick wins) -----
  // If we estimate the case resolves quickly, we score it higher (quick wins)
  // Estimated recovery minutes = avg delay minutes remaining among unresolved
  const unresolvedDelays = dc.checkpoints.filter((c) => c.status === 'DELAYED');
  const avgRemainingMin = unresolvedDelays.length > 0
    ? unresolvedDelays.reduce((s, c) => s + Math.max(0, c.delayMinutes), 0) / unresolvedDelays.length
    : 30;
  // Lower remaining → higher score (quick win). 30min = 25 pts, 360min = 0 pts.
  const quickWinPoints = Math.max(0, Math.min(25, Math.round(25 - (avgRemainingMin - 30) / 13)));

  // ----- 6. Bottleneck severity -----
  const maxSeverity = dc.checkpoints.reduce((m, c) => Math.max(m, c.severity), 0);
  const severityPoints = Math.min(25, Math.round((maxSeverity / 100) * 25));

  // Total, capped 100
  const rawScore = delayPoints + unresolvedPoints + bedPoints + demandPoints + quickWinPoints + severityPoints;
  const score = Math.min(100, Math.round(rawScore));
  const tier = tierFromScore(score);

  // Estimated recovery minutes — for UI display
  const estimatedRecoveryMinutes = Math.round(avgRemainingMin);

  const factors: ScoreFactor[] = [
    { label: 'Delay duration', points: delayPoints },
    { label: 'Unresolved checkpoints', points: unresolvedPoints },
    { label: `${bedType} bed priority`, points: bedPoints },
    { label: `${dc.department.name} demand`, points: demandPoints },
    { label: 'Quick-win potential', points: quickWinPoints },
    { label: 'Bottleneck severity', points: severityPoints },
  ];

  // Persist (upsert)
  await db.recoveryScore.upsert({
    where: { dischargeCaseId: dc.id },
    create: {
      dischargeCaseId: dc.id,
      score,
      tier,
      factors: JSON.stringify(factors),
      estimatedRecoveryMinutes,
    },
    update: {
      score,
      tier,
      factors: JSON.stringify(factors),
      estimatedRecoveryMinutes,
    },
  });

  return { score, tier, factors, estimatedRecoveryMinutes };
}

/** Recompute recovery scores for ALL discharge cases. Used by seed/bootstrap. */
export async function recomputeAllRecoveryScores(): Promise<number> {
  const cases = await db.dischargeCase.findMany({ select: { id: true } });
  let n = 0;
  for (const c of cases) {
    await calculateRecoveryScore(c.id);
    n++;
  }
  return n;
}
