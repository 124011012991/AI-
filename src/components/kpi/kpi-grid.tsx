'use client';

import { KpiCard } from './kpi-card';
import { useApi } from '@/hooks/use-count-up';
import { Skeleton } from '@/components/ui/skeleton';
import type { CapacityMetrics, CapacityRisk } from '@/types';

interface KpiResponse {
  metrics: CapacityMetrics;
  trends: { availableBeds: number; recoverableBeds: number; averageDelayHours: number };
  sparklines: {
    availableBeds: number[];
    recoverableBeds: number[];
    delayedDischarges: number[];
    averageDelayHours: number[];
    bedRecoveryScore: number[];
  };
  unackAlerts: number;
}

export function KpiGrid() {
  const { data, loading } = useApi<KpiResponse>('/api/kpis');

  if (loading || !data) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  const m = data.metrics;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
      <KpiCard
        title="Available Beds"
        value={m.availableBeds}
        unit={`/ ${m.totalBeds}`}
        trend={data.trends.availableBeds}
        sparkline={data.sparklines.availableBeds}
        color="#10b981"
        subtitle="vs yesterday"
        invertTrend={false}
      />
      <KpiCard
        title="Recoverable Beds"
        value={m.recoverableBeds}
        trend={data.trends.recoverableBeds}
        sparkline={data.sparklines.recoverableBeds}
        color="#f59e0b"
        highlight
        subtitle="hidden capacity"
        invertTrend
      />
      <KpiCard
        title="Delayed Discharges"
        value={m.delayedDischarges}
        sparkline={data.sparklines.delayedDischarges}
        color="#f97316"
        subtitle="awaiting resolution"
      />
      <KpiCard
        title="Avg Delay"
        value={m.averageDelayHours}
        unit="hrs"
        decimals={1}
        trend={data.trends.averageDelayHours}
        sparkline={data.sparklines.averageDelayHours}
        color="#dc2626"
        subtitle="per case"
        invertTrend
      />
      <KpiCard
        title="Bed Recovery Score"
        value={m.bedRecoveryScore}
        unit="/100"
        sparkline={data.sparklines.bedRecoveryScore}
        color="#0d9488"
        subtitle="weighted avg"
      />
      <KpiCard
        title="Capacity Risk"
        value={m.capacityRisk === 'HIGH' ? 100 : m.capacityRisk === 'MEDIUM' ? 60 : 20}
        unit=""
        riskBadge={m.capacityRisk as CapacityRisk}
        color="#dc2626"
        subtitle={m.capacityRisk === 'HIGH' ? 'action needed' : m.capacityRisk === 'MEDIUM' ? 'monitor' : 'stable'}
      />
    </div>
  );
}
