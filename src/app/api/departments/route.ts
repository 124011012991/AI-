import { computeDepartmentPressure } from '@/lib/calculations/departments';
import { ok } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const departments = await computeDepartmentPressure();
  return ok({ departments });
}
