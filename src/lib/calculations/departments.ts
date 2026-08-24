/**
 * Department pressure calculation.
 *
 * For each department computes:
 *   - totalBeds, occupiedBeds, availableBeds, recoverableBeds
 *   - bedDemand (from Department row)
 *   - recoveryPressure = (recoverableBeds / totalBeds) * 100 + bedDemand factor
 *
 * Sorted by recoveryPressure desc.
 */

import { db } from '@/lib/db';
import type { DepartmentPressure } from '@/types';

export async function computeDepartmentPressure(): Promise<DepartmentPressure[]> {
  const departments = await db.department.findMany({
    include: {
      beds: { include: { patient: { include: { dischargeCase: { include: { checkpoints: true } } } } } },
    },
  });

  const result: DepartmentPressure[] = departments.map((d) => {
    const totalBeds = d.beds.length;
    let occupiedBeds = 0;
    let availableBeds = 0;
    let recoverableBeds = 0;

    for (const bed of d.beds) {
      // Check if bed is occupied by a discharge-ready patient with unresolved checkpoints
      const patient = bed.patient;
      if (patient?.dischargeReady) {
        const dc = patient.dischargeCase;
        const hasUnresolved = dc?.checkpoints.some((c) => c.status === 'PENDING' || c.status === 'DELAYED');
        if (hasUnresolved) {
          recoverableBeds++;
          continue;
        }
        // Discharge-ready but no unresolved → bed effectively available
        availableBeds++;
        continue;
      }
      switch (bed.status) {
        case 'AVAILABLE': availableBeds++; break;
        case 'OCCUPIED': occupiedBeds++; break;
        case 'RECOVERABLE': recoverableBeds++; break;
        case 'CLEANING': availableBeds++; break;
      }
    }

    const recoverablePct = totalBeds > 0 ? (recoverableBeds / totalBeds) * 100 : 0;
    const demandFactor = d.bedDemand * 0.4; // weight demand
    const recoveryPressure = Math.round(recoverablePct + demandFactor);

    return {
      id: d.id,
      code: d.code,
      name: d.name,
      totalBeds,
      occupiedBeds,
      availableBeds,
      recoverableBeds,
      bedDemand: d.bedDemand,
      recoveryPressure,
    };
  });

  result.sort((a, b) => b.recoveryPressure - a.recoveryPressure);
  return result;
}
