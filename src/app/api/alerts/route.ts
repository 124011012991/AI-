import { db } from '@/lib/db';
import { ok, err } from '@/lib/api-utils';
import type { Severity } from '@/types';

export const dynamic = 'force-dynamic';

const SEVERITY_RANK: Record<Severity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  WARNING: 2,
  INFO: 3,
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const severity = searchParams.get('severity'); // CRITICAL|HIGH|WARNING|INFO
  const acknowledged = searchParams.get('acknowledged'); // 'true' | 'false'

  const where: { severity?: string; acknowledged?: boolean } = {};
  if (severity) where.severity = severity;
  if (acknowledged === 'true') where.acknowledged = true;
  if (acknowledged === 'false') where.acknowledged = false;

  const alerts = await db.alert.findMany({
    where,
    include: { dischargeCase: { include: { patient: { include: { department: true } } } } },
    orderBy: { createdAt: 'desc' },
  });

  // Sort by severity rank first, then by createdAt desc
  const items = [...alerts].sort((a, b) => {
    const ra = SEVERITY_RANK[a.severity as Severity] ?? 99;
    const rb = SEVERITY_RANK[b.severity as Severity] ?? 99;
    if (ra !== rb) return ra - rb;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const counts = {
    total: alerts.length,
    critical: alerts.filter((a) => a.severity === 'CRITICAL').length,
    high: alerts.filter((a) => a.severity === 'HIGH').length,
    warning: alerts.filter((a) => a.severity === 'WARNING').length,
    info: alerts.filter((a) => a.severity === 'INFO').length,
    unacknowledged: alerts.filter((a) => !a.acknowledged).length,
  };

  return ok({ items, counts });
}
