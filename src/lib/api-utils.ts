// CareBridge AI — shared API helpers.

import { NextResponse } from 'next/server';
import type { ApiResponse } from '@/types';

export function ok<T>(data: T, status = 200) {
  return NextResponse.json<ApiResponse<T>>({ success: true, data }, { status });
}

export function err(message: string, status = 500) {
  return NextResponse.json<ApiResponse<never>>({ success: false, error: message }, { status });
}

/** Build the structured facts payload used by all Z.ai prompts. */
export async function buildStructuredFacts() {
  const { computeCapacityMetrics } = await import('@/lib/calculations/capacity');
  const { computeBottleneckDistribution } = await import('@/lib/calculations/bottlenecks');
  const { db } = await import('@/lib/db');

  const capacity = await computeCapacityMetrics();
  const bottlenecks = await computeBottleneckDistribution();

  const topCases = await db.dischargeCase.findMany({
    where: { status: 'PENDING' },
    include: {
      patient: { include: { bed: true, department: true } },
      checkpoints: true,
    },
    orderBy: { priorityScore: 'desc' },
    take: 10,
  });

  const topDelayedCases = topCases.map((dc) => ({
    patientCode: dc.patient.patientCode,
    department: dc.patient.department.name,
    bottleneck: dc.primaryBottleneck,
    delayMinutes: dc.totalDelayMinutes,
    bedType: dc.patient.bed?.bedType ?? 'GENERAL',
  }));

  return {
    hospital: 'Metropolitan General Hospital',
    capacity,
    bottlenecks,
    topDelayedCases,
  };
}
