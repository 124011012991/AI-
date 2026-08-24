import { computeBottleneckDistribution } from '@/lib/calculations/bottlenecks';
import { ok } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const bottlenecks = await computeBottleneckDistribution();
  return ok({ bottlenecks });
}
