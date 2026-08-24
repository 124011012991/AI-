import { computeCapacityMetrics } from '@/lib/calculations/capacity';
import { computeBottleneckDistribution } from '@/lib/calculations/bottlenecks';
import { ok } from '@/lib/api-utils';
import type { CapacityMetrics, BottleneckDistributionEntry } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const capacity: CapacityMetrics = await computeCapacityMetrics();
  const bottlenecks: BottleneckDistributionEntry[] = await computeBottleneckDistribution();
  return ok({ capacity, bottlenecks });
}
