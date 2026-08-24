/**
 * Capacity metrics calculation.
 *
 * Walks all beds & discharge cases to compute the headline KPIs shown across the UI.
 */

import { db } from '@/lib/db';
import type { CapacityMetrics, CapacityRisk } from '@/types';

export async function computeCapacityMetrics(): Promise<CapacityMetrics> {
  const beds = await db.bed.findMany();
  const cases = await db.dischargeCase.findMany({
    include: {
      checkpoints: true,
      recoveryScore: true,
      patient: { include: { bed: true } },
    },
  });

  let availableBeds = 0;
  let occupiedBeds = 0;
  let recoverableBeds = 0;
  let cleaningBeds = 0;

  // Recoverable definition:
  //   patient.dischargeReady === true AND ≥1 checkpoint PENDING or DELAYED
  // We compute this from dischargeCases (each case has a bed via patient).
  const recoverableBedIds = new Set<string>();
  let delayedDischarges = 0;
  let totalDelayMinutes = 0;
  let delayCaseCount = 0;
  let scoreSum = 0;
  let scoreCount = 0;

  for (const dc of cases) {
    const hasUnresolved = dc.checkpoints.some((c) => c.status === 'PENDING' || c.status === 'DELAYED');
    const hasDelay = dc.checkpoints.some((c) => c.status === 'DELAYED');
    if (dc.patient?.bedId) {
      if (hasUnresolved) recoverableBedIds.add(dc.patient.bedId);
    }
    if (hasDelay) {
      delayedDischarges++;
      totalDelayMinutes += dc.totalDelayMinutes;
      delayCaseCount++;
    }
    if (dc.recoveryScore) {
      scoreSum += dc.recoveryScore.score;
      scoreCount++;
    }
  }

  for (const bed of beds) {
    if (recoverableBedIds.has(bed.id)) {
      recoverableBeds++;
      continue;
    }
    switch (bed.status) {
      case 'AVAILABLE': availableBeds++; break;
      case 'OCCUPIED': occupiedBeds++; break;
      case 'RECOVERABLE': recoverableBeds++; break; // bed-status fallback
      case 'CLEANING': cleaningBeds++; break;
    }
  }

  const totalBeds = beds.length;
  const averageDelayHours = delayCaseCount > 0 ? totalDelayMinutes / delayCaseCount / 60 : 0;
  const bedRecoveryScore = scoreCount > 0 ? Math.round(scoreSum / scoreCount) : 0;

  const capacityRisk: CapacityRisk = computeRisk(recoverableBeds, averageDelayHours);

  return {
    availableBeds,
    recoverableBeds,
    occupiedBeds,
    cleaningBeds,
    totalBeds,
    delayedDischarges,
    averageDelayHours: Number(averageDelayHours.toFixed(2)),
    bedRecoveryScore,
    capacityRisk,
  };
}

export function computeRisk(recoverableBeds: number, avgDelayHours: number): CapacityRisk {
  if (recoverableBeds > 10 || avgDelayHours > 3) return 'HIGH';
  if (recoverableBeds > 5 || avgDelayHours > 1.5) return 'MEDIUM';
  return 'LOW';
}
