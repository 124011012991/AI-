import { computeForecast, CRITICAL_THRESHOLD_BEDS } from '@/lib/calculations/forecasting';
import { ok } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const points = await computeForecast();
  return ok({ points, criticalThreshold: CRITICAL_THRESHOLD_BEDS });
}
