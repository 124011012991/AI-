import { db } from '@/lib/db';
import { ok } from '@/lib/api-utils';
import type { ScoreFactor, Tier } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') ?? '10', 10);

  const scores = await db.recoveryScore.findMany({
    include: {
      dischargeCase: {
        include: { patient: { include: { bed: true, department: true } } },
      },
    },
    orderBy: { score: 'desc' },
    take: Number.isNaN(limit) ? 10 : Math.max(1, Math.min(50, limit)),
  });

  const items = scores.map((s) => ({
    id: s.id,
    dischargeCaseId: s.dischargeCaseId,
    score: s.score,
    tier: s.tier as Tier,
    factors: JSON.parse(s.factors) as ScoreFactor[],
    estimatedRecoveryMinutes: s.estimatedRecoveryMinutes,
    patientCode: s.dischargeCase.patient.patientCode,
    patientName: s.dischargeCase.patient.name,
    department: s.dischargeCase.patient.department.name,
    bedNumber: s.dischargeCase.patient.bed?.bedNumber ?? null,
    primaryBottleneck: s.dischargeCase.primaryBottleneck,
  }));

  return ok({ items });
}
