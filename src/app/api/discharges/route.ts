import { db } from '@/lib/db';
import { ok, err } from '@/lib/api-utils';
import type { DischargeListItem, CheckpointType, BedType, Tier } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const department = searchParams.get('department'); // dept code
  const bottleneck = searchParams.get('bottleneck'); // checkpoint type
  const minScore = searchParams.get('minScore');
  const priority = searchParams.get('priority'); // tier
  const search = searchParams.get('search');

  const cases = await db.dischargeCase.findMany({
    include: {
      patient: { include: { bed: true, department: true } },
      department: true,
      checkpoints: true,
      recoveryScore: true,
    },
    orderBy: { priorityScore: 'desc' },
  });

  let items: DischargeListItem[] = cases.map((dc) => ({
    id: dc.id,
    patientId: dc.patientId,
    patientCode: dc.patient.patientCode,
    patientName: dc.patient.name,
    age: dc.patient.age,
    gender: dc.patient.gender,
    bedNumber: dc.patient.bed?.bedNumber ?? null,
    bedType: (dc.patient.bed?.bedType ?? 'GENERAL') as BedType,
    departmentCode: dc.department.code,
    departmentName: dc.department.name,
    dischargeReadyAt: dc.dischargeReadyAt.toISOString(),
    status: dc.status as 'PENDING' | 'COMPLETED',
    primaryBottleneck: dc.primaryBottleneck as CheckpointType | null,
    totalDelayMinutes: dc.totalDelayMinutes,
    priorityScore: dc.priorityScore,
    score: dc.recoveryScore?.score ?? 0,
    tier: (dc.recoveryScore?.tier ?? 'LOW') as Tier,
    estimatedRecoveryMinutes: dc.recoveryScore?.estimatedRecoveryMinutes ?? 0,
    capacityImpact: 1,
  }));

  if (department) {
    items = items.filter((i) => i.departmentCode === department);
  }
  if (bottleneck) {
    items = items.filter((i) => i.primaryBottleneck === bottleneck);
  }
  if (minScore) {
    const m = parseInt(minScore, 10);
    if (!Number.isNaN(m)) items = items.filter((i) => i.score >= m);
  }
  if (priority) {
    items = items.filter((i) => i.tier === priority);
  }
  if (search) {
    const s = search.toLowerCase();
    items = items.filter(
      (i) =>
        i.patientCode.toLowerCase().includes(s) ||
        i.patientName.toLowerCase().includes(s) ||
        i.bedNumber?.toLowerCase().includes(s)
    );
  }

  // Re-sort by score desc, then by delay desc
  items.sort((a, b) => b.score - a.score || b.totalDelayMinutes - a.totalDelayMinutes);

  return ok({ items, total: items.length });
}
