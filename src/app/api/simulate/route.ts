import { runSimulation } from '@/lib/calculations/simulation';
import { ok, err } from '@/lib/api-utils';
import type { SimulationInputs } from '@/types';

export const dynamic = 'force-dynamic';

function validate(inputs: Partial<SimulationInputs>): inputs is SimulationInputs {
  const keys: (keyof SimulationInputs)[] = [
    'insuranceStaff', 'pharmacyStaff', 'additionalTransport', 'billingStaff', 'expectedDischarges', 'emergencyDemand',
  ];
  for (const k of keys) {
    if (typeof inputs[k] !== 'number' || Number.isNaN(inputs[k])) return false;
  }
  return true;
}

export async function POST(request: Request) {
  let body: Partial<SimulationInputs>;
  try {
    body = await request.json();
  } catch {
    return err('Invalid JSON body', 400);
  }
  if (!validate(body)) {
    return err('Missing or invalid simulation inputs', 400);
  }
  const result = await runSimulation(body);
  return ok(result);
}
