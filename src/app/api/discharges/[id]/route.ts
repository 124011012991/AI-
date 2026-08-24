import { db } from '@/lib/db';
import { ok, err } from '@/lib/api-utils';
import { calculateRecoveryScore } from '@/lib/calculations/recovery-score';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const dc = await db.dischargeCase.findUnique({
    where: { id },
    include: {
      patient: { include: { bed: true, department: true } },
      department: true,
      checkpoints: { orderBy: { requestedAt: 'asc' } },
      timeline: { orderBy: { timestamp: 'asc' } },
      recoveryScore: true,
    },
  });

  if (!dc) return err('Discharge case not found', 404);

  // Ensure recovery score is fresh (recompute on access — cheap)
  await calculateRecoveryScore(dc.id);
  const fresh = await db.dischargeCase.findUnique({
    where: { id },
    include: {
      patient: { include: { bed: true, department: true } },
      department: true,
      checkpoints: { orderBy: { requestedAt: 'asc' } },
      timeline: { orderBy: { timestamp: 'asc' } },
      recoveryScore: true,
    },
  });

  return ok({ dischargeCase: fresh });
}
