import { db } from '@/lib/db';
import { ok } from '@/lib/api-utils';
import type { CheckpointType } from '@/types';
import { CHECKPOINT_ORDER, CHECKPOINT_LABELS } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const checkpoints = await db.checkpoint.findMany();

  const byType = new Map<string, { total: number; completed: number; pending: number; delayed: number; totalDelayMin: number }>();
  for (const t of CHECKPOINT_ORDER) {
    byType.set(t, { total: 0, completed: 0, pending: 0, delayed: 0, totalDelayMin: 0 });
  }
  for (const cp of checkpoints) {
    const e = byType.get(cp.type);
    if (!e) continue;
    e.total++;
    if (cp.status === 'COMPLETED') e.completed++;
    if (cp.status === 'PENDING') e.pending++;
    if (cp.status === 'DELAYED') e.delayed++;
    e.totalDelayMin += cp.delayMinutes;
  }

  const stats = CHECKPOINT_ORDER.map((t) => {
    const e = byType.get(t)!;
    return {
      type: t as CheckpointType,
      label: CHECKPOINT_LABELS[t],
      total: e.total,
      completed: e.completed,
      pending: e.pending,
      delayed: e.delayed,
      avgDelayMinutes: e.delayed > 0 ? Math.round(e.totalDelayMin / e.delayed) : 0,
      completionRate: e.total > 0 ? Math.round((e.completed / e.total) * 100) : 0,
    };
  });

  const totalCheckpoints = checkpoints.length;
  const completed = checkpoints.filter((c) => c.status === 'COMPLETED').length;
  const pending = checkpoints.filter((c) => c.status === 'PENDING').length;
  const delayed = checkpoints.filter((c) => c.status === 'DELAYED').length;

  return ok({
    stats,
    summary: { totalCheckpoints, completed, pending, delayed, completionRate: totalCheckpoints > 0 ? Math.round((completed / totalCheckpoints) * 100) : 0 },
  });
}
