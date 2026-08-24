/**
 * What-If Simulator.
 *
 * Takes staffing & demand inputs, computes a baseline state (current), then
 * applies scaling factors to estimate the "after" state.
 *
 * Scaling factors:
 *  - Each additional insurance staff reduces insurance delays by ~30% and avg insurance delay by ~25%
 *  - Each additional billing staff reduces billing delays by ~25%
 *  - Additional transport reduces transport delays by ~35% per unit
 *  - Pharmacy staff reduces pharmacy delays by ~25% per FTE
 *  - Higher expectedDischarges linearly increases recovered beds
 *  - Higher emergency demand reduces net available beds
 *
 * Side effect: persists a SimulationRun record.
 */

import { db } from '@/lib/db';
import type { SimulationInputs, SimulationResult, SimulationState, CapacityRisk } from '@/types';
import { computeCapacityMetrics, computeRisk } from './capacity';
import { computeBottleneckDistribution } from './bottlenecks';

// Baseline staff assumptions (current state)
const BASELINE = {
  insuranceStaff: 2,
  pharmacyStaff: 1,
  additionalTransport: 1,
  billingStaff: 1,
};

export async function runSimulation(inputs: SimulationInputs): Promise<SimulationResult> {
  const metrics = await computeCapacityMetrics();
  const bottlenecks = await computeBottleneckDistribution();

  const before: SimulationState = {
    availableBeds: metrics.availableBeds,
    recoverableBeds: metrics.recoverableBeds,
    averageDelayHours: metrics.averageDelayHours,
    bedRecoveryScore: metrics.bedRecoveryScore,
    capacityRisk: metrics.capacityRisk,
  };

  // Compute per-bottleneck reduction based on staffing deltas
  const insDelta = inputs.insuranceStaff - BASELINE.insuranceStaff;
  const pharDelta = inputs.pharmacyStaff - BASELINE.pharmacyStaff;
  const transDelta = inputs.additionalTransport - BASELINE.additionalTransport;
  const billDelta = inputs.billingStaff - BASELINE.billingStaff;

  const insuranceReductionPct = Math.max(0, Math.min(0.85, insDelta * 0.30));
  const pharmacyReductionPct = Math.max(0, Math.min(0.85, pharDelta * 0.25));
  const transportReductionPct = Math.max(0, Math.min(0.85, transDelta * 0.35));
  const billingReductionPct = Math.max(0, Math.min(0.85, billDelta * 0.25));

  // Total weighted delay reduction across all bottlenecks
  const totalDelays = bottlenecks.reduce((s, b) => s + b.delays, 0) || 1;
  let weightedReduction = 0;
  for (const b of bottlenecks) {
    let r = 0;
    if (b.type === 'INSURANCE') r = insuranceReductionPct;
    else if (b.type === 'BILLING') r = billingReductionPct;
    else if (b.type === 'PHARMACY') r = pharmacyReductionPct;
    else if (b.type === 'TRANSPORT') r = transportReductionPct;
    weightedReduction += (b.delays / totalDelays) * r;
  }
  weightedReduction = Math.min(0.7, weightedReduction);

  // Beds recovered = recoverable * reduction + expectedDischarges * 0.4 (additional throughput)
  //   - emergency demand * 0.3 reduces net available (boarding pressure)
  const recoveredFromBottlenecks = Math.round(metrics.recoverableBeds * weightedReduction);
  const recoveredFromDischarges = Math.round(inputs.expectedDischarges * 0.4);
  const lostToEmergencyDemand = Math.round(inputs.emergencyDemand * 0.3);

  const netRecoveredBeds = Math.max(
    0,
    recoveredFromBottlenecks + recoveredFromDischarges - lostToEmergencyDemand
  );

  const after: SimulationState = {
    availableBeds: Math.max(0, metrics.availableBeds + netRecoveredBeds - lostToEmergencyDemand + recoveredFromDischarges),
    recoverableBeds: Math.max(0, metrics.recoverableBeds - netRecoveredBeds),
    averageDelayHours: Number((metrics.averageDelayHours * (1 - weightedReduction)).toFixed(2)),
    bedRecoveryScore: Math.min(100, Math.round(metrics.bedRecoveryScore * (1 + weightedReduction * 0.4))),
    capacityRisk: 'LOW' as CapacityRisk,
  };
  after.capacityRisk = computeRisk(after.recoverableBeds, after.averageDelayHours);

  // Improvement % — relative increase in available beds
  const improvementPct = before.availableBeds > 0
    ? Number((((after.availableBeds - before.availableBeds) / before.availableBeds) * 100).toFixed(1))
    : 0;

  const breakdown = {
    insuranceReductionPct: Math.round(insuranceReductionPct * 100),
    billingReductionPct: Math.round(billingReductionPct * 100),
    pharmacyReductionPct: Math.round(pharmacyReductionPct * 100),
    transportReductionPct: Math.round(transportReductionPct * 100),
    netRecoveredBeds,
  };

  // Persist
  await db.simulationRun.create({
    data: {
      inputs: JSON.stringify(inputs),
      beforeState: JSON.stringify(before),
      afterState: JSON.stringify(after),
      improvementPct,
    },
  });

  return { before, after, improvementPct, breakdown };
}

// Preset scenarios for the simulator UI
export const SIMULATION_PRESETS: Array<{ id: string; label: string; description: string; inputs: SimulationInputs }> = [
  {
    id: 'insurance',
    label: 'Insurance Bottleneck',
    description: 'Add 2 insurance staff to clear authorization backlog',
    inputs: { insuranceStaff: 4, pharmacyStaff: 1, additionalTransport: 1, billingStaff: 1, expectedDischarges: 5, emergencyDemand: 2 },
  },
  {
    id: 'pharmacy',
    label: 'Pharmacy Surge',
    description: 'Add 2 discharge pharmacists',
    inputs: { insuranceStaff: 2, pharmacyStaff: 3, additionalTransport: 1, billingStaff: 1, expectedDischarges: 6, emergencyDemand: 2 },
  },
  {
    id: 'transport',
    label: 'Transport Shortage',
    description: 'Contract 3 additional transport units',
    inputs: { insuranceStaff: 2, pharmacyStaff: 1, additionalTransport: 4, billingStaff: 1, expectedDischarges: 5, emergencyDemand: 2 },
  },
  {
    id: 'billing',
    label: 'Billing Backlog',
    description: 'Add 2 billing specialists',
    inputs: { insuranceStaff: 2, pharmacyStaff: 1, additionalTransport: 1, billingStaff: 3, expectedDischarges: 5, emergencyDemand: 2 },
  },
  {
    id: 'discharge',
    label: 'Mass Discharge',
    description: 'Push 15 expected discharges in next shift',
    inputs: { insuranceStaff: 3, pharmacyStaff: 2, additionalTransport: 2, billingStaff: 2, expectedDischarges: 15, emergencyDemand: 3 },
  },
  {
    id: 'emergency',
    label: 'Emergency Surge',
    description: 'High ED demand, 8 emergency admissions expected',
    inputs: { insuranceStaff: 3, pharmacyStaff: 2, additionalTransport: 2, billingStaff: 2, expectedDischarges: 8, emergencyDemand: 8 },
  },
];

export const DEFAULT_SIMULATION_INPUTS: SimulationInputs = {
  insuranceStaff: 2,
  pharmacyStaff: 1,
  additionalTransport: 1,
  billingStaff: 1,
  expectedDischarges: 5,
  emergencyDemand: 2,
};
