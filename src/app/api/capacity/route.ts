import { computeCapacityMetrics } from '@/lib/calculations/capacity';
import { computeDepartmentPressure } from '@/lib/calculations/departments';
import { ok } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const capacity = await computeCapacityMetrics();
  const departments = await computeDepartmentPressure();
  return ok({ capacity, departments });
}
