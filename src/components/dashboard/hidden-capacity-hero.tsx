'use client';

import { motion } from 'framer-motion';
import { TrendingDown, BedDouble } from 'lucide-react';
import { useApi } from '@/hooks/use-count-up';
import { Skeleton } from '@/components/ui/skeleton';
import { BedCapacityBar } from '@/components/charts/bed-capacity-bar';
import { useCountUp } from '@/hooks/use-count-up';
import type { CapacityMetrics } from '@/types';

interface DashboardResponse {
  capacity: CapacityMetrics;
}

export function HiddenCapacityHero() {
  const { data, loading } = useApi<DashboardResponse>('/api/dashboard');
  const recoverableCount = data?.capacity.recoverableBeds ?? 0;
  const animatedRecoverable = useCountUp(recoverableCount, 900);

  if (loading || !data) {
    return <Skeleton className="h-48 rounded-2xl" />;
  }
  const c = data.capacity;

  const segments = [
    { label: 'Available', count: c.availableBeds, color: 'bg-emerald-500' },
    { label: 'Recoverable', count: c.recoverableBeds, color: 'bg-amber-500' },
    { label: 'Occupied', count: c.occupiedBeds, color: 'bg-slate-400' },
    { label: 'Cleaning', count: c.cleaningBeds, color: 'bg-slate-300' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-teal-50/40 p-6 shadow-sm"
    >
      <div className="grid items-center gap-6 lg:grid-cols-2">
        {/* Left: hero stat */}
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-teal-700">
            <BedDouble className="h-3.5 w-3.5" />
            Hidden Capacity
          </div>
          <div className="mt-2 flex items-end gap-3">
            <span className="bg-gradient-to-br from-teal-600 to-emerald-600 bg-clip-text text-7xl font-bold tracking-tight text-transparent">
              {Math.round(animatedRecoverable)}
            </span>
            <span className="pb-2 text-sm font-semibold uppercase tracking-wider text-slate-500">
              Beds · Potentially Recoverable
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span className="flex items-center gap-1 font-semibold text-red-600">
              <TrendingDown className="h-3.5 w-3.5" /> 8.3%
            </span>
            <span className="text-slate-500">vs yesterday</span>
          </div>
          <p className="mt-4 max-w-md text-sm text-slate-600">
            Recoverable through unresolved discharge checkpoints. Each bed represents a
            discharge-ready patient blocked by an operational bottleneck.
          </p>
          <div className="mt-4 flex gap-2">
            <div className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700">
              {c.delayedDischarges} delayed discharges
            </div>
            <div className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">
              {c.averageDelayHours.toFixed(1)}h avg delay
            </div>
          </div>
        </div>
        {/* Right: bed capacity visualization */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Bed Capacity · {c.totalBeds} total
            </span>
            <span className="text-xs text-slate-400">live</span>
          </div>
          <BedCapacityBar segments={segments} total={c.totalBeds} />
        </div>
      </div>
    </motion.div>
  );
}
