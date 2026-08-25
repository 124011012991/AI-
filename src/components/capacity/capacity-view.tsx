'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { CapacityForecastChart } from '@/components/charts/capacity-forecast-chart';
import { DepartmentPressureChart } from '@/components/charts/department-pressure-chart';
import { useApi } from '@/hooks/use-count-up';
import { useUIStore } from '@/stores/ui-store';
import type { CapacityMetrics, DepartmentPressure, ForecastPoint, BottleneckDistributionEntry } from '@/types';
import { CHECKPOINT_LABELS } from '@/types';
import { BedDouble, Clock, TrendingUp, ArrowRight } from 'lucide-react';

interface CapacityResponse {
  capacity: CapacityMetrics;
  departments: DepartmentPressure[];
}
interface ForecastResponse {
  points: ForecastPoint[];
  criticalThreshold: number;
}
interface BottleneckResponse {
  bottlenecks: BottleneckDistributionEntry[];
}

const SEVERITY_ROW_STYLE = (s: number) =>
  s >= 80 ? 'bg-red-50/60' : s >= 60 ? 'bg-orange-50/60' : s >= 40 ? 'bg-amber-50/60' : '';

function MiniStat({ label, value, sub, color }: { label: string; value: number | string; sub?: string; color?: string }) {
  return (
    <Card className="p-4">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${color ?? 'text-slate-900'}`}>{value}</div>
      {sub && <div className="text-[10px] text-slate-500">{sub}</div>}
    </Card>
  );
}

export function CapacityView() {
  const { setDepartmentFilter, setCurrentView } = useUIStore();
  const { data: capData, loading: capLoading } = useApi<CapacityResponse>('/api/capacity');
  const { data: fcData, loading: fcLoading } = useApi<ForecastResponse>('/api/forecast');
  const { data: bnData, loading: bnLoading } = useApi<BottleneckResponse>('/api/bottlenecks');

  const cap = capData?.capacity;
  const forecast = fcData?.points ?? [];
  const h6 = forecast.find((p) => p.hourOffset === 6);
  const potentialGain = h6 ? h6.recoverableBeds - h6.predictedRecoverableBeds : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-5"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Capacity Intelligence</h1>
        <p className="text-sm text-slate-500">
          Forecast available beds over the next 24 hours and identify recovery opportunities by department.
        </p>
      </div>

      {/* KPI summary row */}
      {capLoading || !cap ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <MiniStat label="Available" value={cap.availableBeds} sub={`of ${cap.totalBeds} beds`} color="text-emerald-600" />
          <MiniStat label="Recoverable" value={cap.recoverableBeds} sub="hidden capacity" color="text-amber-600" />
          <MiniStat label="Occupied" value={cap.occupiedBeds} sub="active patients" color="text-slate-700" />
          <MiniStat label="Avg Delay" value={`${cap.averageDelayHours.toFixed(1)}h`} sub={`${cap.delayedDischarges} delayed`} color="text-red-600" />
        </div>
      )}

      {/* Forecast chart + side panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Capacity Impact Prediction</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">Next 24 hours · projected bed availability</div>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-slate-500">
              <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-sm bg-slate-400" />Current</span>
              <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-sm bg-teal-600" />Predicted</span>
              <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-sm bg-red-500" />Critical</span>
            </div>
          </div>
          {fcLoading || !fcData ? (
            <Skeleton className="h-[320px] w-full rounded-xl" />
          ) : (
            <CapacityForecastChart points={forecast} criticalThreshold={fcData.criticalThreshold} />
          )}
        </Card>

        <Card className="p-5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Next 6 Hours</div>
          <div className="mt-2 space-y-3">
            <div>
              <div className="text-xs text-slate-500">Current recoverable beds</div>
              <div className="text-3xl font-bold text-amber-600">{h6?.recoverableBeds ?? 0}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Predicted in 6h</div>
              <div className="text-3xl font-bold text-slate-700">{h6?.predictedRecoverableBeds ?? 0}</div>
            </div>
            <div className="rounded-lg bg-emerald-50 p-3">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                <TrendingUp className="h-3 w-3" /> Potential Capacity Gain
              </div>
              <div className="mt-0.5 flex items-center gap-1">
                <span className="text-2xl font-bold text-emerald-700">+{Math.max(0, potentialGain)}</span>
                <span className="text-xs text-emerald-600">beds</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Forecast confidence</div>
              <div className="mt-1 flex items-center gap-2">
                <BedDouble className="h-3 w-3 text-teal-600" />
                <span className="text-xs font-semibold text-slate-700">Medium · based on 24h history</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Bottleneck Analytics Table */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Bottleneck Analytics</div>
            <div className="mt-0.5 text-sm font-bold text-slate-900">Per-checkpoint recovery potential</div>
          </div>
        </div>
        {bnLoading || !bnData ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3">Checkpoint</th>
                  <th className="py-2 pr-3 text-right">Delays</th>
                  <th className="py-2 pr-3 text-right">Avg Delay</th>
                  <th className="py-2 pr-3 text-right">Beds Blocked</th>
                  <th className="py-2 pr-3 text-right">Recovery Potential</th>
                  <th className="py-2 pr-3 text-right">Severity</th>
                </tr>
              </thead>
              <tbody>
                {bnData.bottlenecks.map((b) => (
                  <tr key={b.type} className={`border-b border-slate-100 ${SEVERITY_ROW_STYLE(b.severity)}`}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{b.label}</td>
                    <td className="py-2.5 pr-3 text-right font-semibold text-slate-700">{b.delays}</td>
                    <td className="py-2.5 pr-3 text-right text-slate-700">{b.avgDelayHours.toFixed(1)}h</td>
                    <td className="py-2.5 pr-3 text-right text-slate-700">{b.bedsBlocked}</td>
                    <td className="py-2.5 pr-3 text-right">
                      <Badge className="border border-emerald-200 bg-emerald-50 text-emerald-700">
                        +{b.bedsBlocked} beds
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      <div className="ml-auto flex w-16 items-center gap-1.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full ${b.severity >= 80 ? 'bg-red-500' : b.severity >= 60 ? 'bg-orange-500' : 'bg-amber-500'}`}
                            style={{ width: `${b.severity}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-slate-700">{b.severity}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Department comparison */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Department Comparison</div>
            <div className="mt-0.5 text-sm font-bold text-slate-900">Recovery pressure by department · click to filter</div>
          </div>
          <button
            onClick={() => setCurrentView('discharge-queue')}
            className="flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
          >
            View queue <ArrowRight className="h-3 w-3" />
          </button>
        </div>
        {capLoading || !capData ? (
          <Skeleton className="h-[260px] w-full rounded-xl" />
        ) : (
          <DepartmentPressureChart
            data={capData.departments}
            onBarClick={(code) => {
              setDepartmentFilter(code);
              setCurrentView('discharge-queue');
            }}
          />
        )}
      </Card>
    </motion.div>
  );
}
