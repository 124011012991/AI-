'use client';

import { motion } from 'framer-motion';
import { KpiGrid } from '@/components/kpi/kpi-grid';
import { HiddenCapacityHero } from '@/components/dashboard/hidden-capacity-hero';
import { BottleneckChartCard } from '@/components/dashboard/bottleneck-chart-card';
import { AiRootCauseCard } from '@/components/dashboard/ai-root-cause-card';
import { PatientTable } from '@/components/patients/patient-table';

export function OverviewView() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-5"
    >
      {/* Page heading */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Operations Overview</h1>
          <p className="text-sm text-slate-500">
            Real-time capacity recovery intelligence across Metropolitan General Hospital.
          </p>
        </div>
      </div>

      {/* A. KPI Cards */}
      <KpiGrid />

      {/* B. Hidden Capacity Hero */}
      <HiddenCapacityHero />

      {/* C. Bottleneck + AI root cause */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <BottleneckChartCard />
        </div>
        <div className="lg:col-span-2">
          <AiRootCauseCard />
        </div>
      </div>

      {/* D. Priority Recovery Queue */}
      <PatientTable limit={10} />
    </motion.div>
  );
}
