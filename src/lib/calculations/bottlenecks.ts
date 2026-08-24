/**
 * Bottleneck distribution calculation.
 *
 * For each of 7 checkpoint types, computes:
 *   - delays (PENDING + DELAYED count)
 *   - pending count
 *   - delayed count
 *   - avg delay hours
 *   - total delay hours
 *   - beds blocked (distinct beds tied up by this checkpoint)
 *   - severity (max severity observed across this type)
 *
 * Sorted by delays desc (then severity desc).
 */

import { db } from '@/lib/db';
import type { BottleneckDistributionEntry, CheckpointType } from '@/types';
import { CHECKPOINT_LABELS, CHECKPOINT_ORDER } from '@/types';

export async function computeBottleneckDistribution(): Promise<BottleneckDistributionEntry[]> {
  const checkpoints = await db.checkpoint.findMany({
    include: {
      dischargeCase: { include: { patient: { include: { bed: true } } } },
    },
  });

  const byType = new Map<CheckpointType, BottleneckDistributionEntry>();

  for (const type of CHECKPOINT_ORDER) {
    byType.set(type, {
      type,
      label: CHECKPOINT_LABELS[type],
      delays: 0,
      pending: 0,
      delayed: 0,
      avgDelayHours: 0,
      totalDelayHours: 0,
      bedsBlocked: 0,
      severity: 0,
    });
  }

  for (const cp of checkpoints) {
    const entry = byType.get(cp.type as CheckpointType);
    if (!entry) continue;
    if (cp.status === 'PENDING' || cp.status === 'DELAYED') {
      entry.delays++;
      if (cp.status === 'PENDING') entry.pending++;
      if (cp.status === 'DELAYED') entry.delayed++;
      entry.totalDelayHours += cp.delayMinutes / 60;
      entry.severity = Math.max(entry.severity, cp.severity);
      if (cp.dischargeCase?.patient?.bedId) {
        entry.bedsBlocked++; // simple count; we'll dedupe below
      }
    }
  }

  // Dedupe bedsBlocked per type via distinct bed IDs
  for (const type of CHECKPOINT_ORDER) {
    const cps = checkpoints.filter(
      (c) => c.type === type && (c.status === 'PENDING' || c.status === 'DELAYED')
    );
    const distinctBeds = new Set(
      cps.map((c) => c.dischargeCase?.patient?.bedId).filter(Boolean) as string[]
    );
    byType.get(type)!.bedsBlocked = distinctBeds.size;
  }

  // Finalize avgDelayHours
  const result: BottleneckDistributionEntry[] = [];
  for (const type of CHECKPOINT_ORDER) {
    const e = byType.get(type)!;
    e.avgDelayHours = e.delays > 0 ? Number((e.totalDelayHours / e.delays).toFixed(2)) : 0;
    result.push(e);
  }

  // Sort: delays desc, then severity desc
  result.sort((a, b) => b.delays - a.delays || b.severity - a.severity);
  return result;
}
