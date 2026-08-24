'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, Search, ArrowUpDown } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useUIStore } from '@/stores/ui-store';
import { useApi } from '@/hooks/use-count-up';
import { CHECKPOINT_LABELS, CHECKPOINT_ORDER, TIER_COLORS } from '@/types';
import type { DischargeListItem, CheckpointType, Tier } from '@/types';

interface Response {
  items: DischargeListItem[];
  total: number;
}

function formatDelay(min: number): string {
  if (min <= 0) return '—';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

const TIER_BADGE_STYLE: Record<Tier, string> = {
  CRITICAL: 'bg-red-50 text-red-700 border-red-200',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
  MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
  LOW: 'bg-slate-50 text-slate-600 border-slate-200',
};

const BOTTLENECK_BADGE_STYLE: Record<string, string> = {
  INSURANCE: 'bg-red-50 text-red-700 border-red-200',
  BILLING: 'bg-orange-50 text-orange-700 border-orange-200',
  PHARMACY: 'bg-amber-50 text-amber-700 border-amber-200',
  LAB: 'bg-amber-50 text-amber-700 border-amber-200',
  TRANSPORT: 'bg-slate-100 text-slate-700 border-slate-200',
  DOCTOR: 'bg-teal-50 text-teal-700 border-teal-200',
  FAMILY: 'bg-slate-100 text-slate-700 border-slate-200',
};

interface PatientTableProps {
  limit?: number;
  showFilters?: boolean;
  title?: string;
}

export function PatientTable({ limit, showFilters = true, title = 'Priority Recovery Queue' }: PatientTableProps) {
  const { selectedPatientId, setSelectedPatientId, selectedBottleneckFilter, setBottleneckFilter, selectedDepartmentFilter, setDepartmentFilter, searchQuery, setSearchQuery } = useUIStore();
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [localSearch, setLocalSearch] = useState(searchQuery);

  // Sync external search debounced
  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(localSearch), 250);
    return () => clearTimeout(t);
  }, [localSearch, setSearchQuery]);

  const params = new URLSearchParams();
  if (selectedDepartmentFilter) params.set('department', selectedDepartmentFilter);
  if (selectedBottleneckFilter) params.set('bottleneck', selectedBottleneckFilter);
  if (priorityFilter !== 'all') params.set('priority', priorityFilter);
  if (searchQuery) params.set('search', searchQuery);

  const url = `/api/discharges${params.toString() ? `?${params.toString()}` : ''}`;
  const { data, loading } = useApi<Response>(url);
  const items = data?.items ?? [];
  const shown = limit ? items.slice(0, limit) : items;

  return (
    <Card className="p-5">
      {showFilters && (
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Priority Recovery Queue
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">{title}</h2>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {data?.total ?? 0} cases
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={selectedDepartmentFilter ?? 'all'} onValueChange={(v) => setDepartmentFilter(v === 'all' ? null : v)}>
              <SelectTrigger className="h-9 w-[150px] text-xs">
                <SelectValue placeholder="All departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All departments</SelectItem>
                <SelectItem value="CARD">Cardiology</SelectItem>
                <SelectItem value="EMER">Emergency</SelectItem>
                <SelectItem value="GMED">General Medicine</SelectItem>
                <SelectItem value="NEUR">Neurology</SelectItem>
                <SelectItem value="ORTH">Orthopedics</SelectItem>
              </SelectContent>
            </Select>
            <Select value={selectedBottleneckFilter ?? 'all'} onValueChange={(v) => setBottleneckFilter(v === 'all' ? null : (v as CheckpointType))}>
              <SelectTrigger className="h-9 w-[160px] text-xs">
                <SelectValue placeholder="All bottlenecks" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All bottlenecks</SelectItem>
                {CHECKPOINT_ORDER.map((t) => (
                  <SelectItem key={t} value={t}>{CHECKPOINT_LABELS[t]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="h-9 w-[130px] text-xs">
                <SelectValue placeholder="All priorities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All priorities</SelectItem>
                <SelectItem value="CRITICAL">Critical</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
              </SelectContent>
            </Select>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search P-1001, name…"
                className="h-9 w-[180px] pl-8 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      <div className="-mx-5 overflow-x-auto px-5">
        <table className="w-full min-w-[900px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-2 pr-2">#</th>
              <th className="py-2 pr-3">Patient</th>
              <th className="py-2 pr-3">Bed</th>
              <th className="py-2 pr-3">Department</th>
              <th className="py-2 pr-3">Primary Bottleneck</th>
              <th className="py-2 pr-3">Delay</th>
              <th className="py-2 pr-3">Recovery Score</th>
              <th className="py-2 pr-3">Est. Recovery</th>
              <th className="py-2 pr-3">Impact</th>
              <th className="py-2 pr-2"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={10} className="py-3">
                    <Skeleton className="h-10 w-full" />
                  </td>
                </tr>
              ))
            ) : shown.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 text-center text-sm text-slate-500">
                  No discharge cases match the current filters.
                </td>
              </tr>
            ) : (
              shown.map((item, idx) => {
                const tierColors = TIER_COLORS[item.tier];
                const isSelected = selectedPatientId === item.id;
                return (
                  <motion.tr
                    key={item.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.02, 0.4) }}
                    onClick={() => setSelectedPatientId(item.id)}
                    className={`cursor-pointer border-b border-slate-100 transition-colors hover:bg-slate-50 ${
                      isSelected ? 'bg-teal-50/40' : ''
                    }`}
                  >
                    <td className="py-3 pr-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
                        {(idx + 1)}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-900">{item.patientCode}</div>
                      <div className="text-xs text-slate-500">{item.patientName}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-medium text-slate-700">{item.bedNumber ?? '—'}</div>
                      <div className="text-[10px] uppercase tracking-wide text-slate-400">{item.bedType ?? ''}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <Badge variant="outline" className="border-slate-200 bg-slate-50 text-xs text-slate-700">
                        {item.departmentCode}
                      </Badge>
                    </td>
                    <td className="py-3 pr-3">
                      {item.primaryBottleneck ? (
                        <Badge className={`border ${BOTTLENECK_BADGE_STYLE[item.primaryBottleneck] ?? 'bg-slate-50 text-slate-600 border-slate-200'} text-xs`}>
                          {CHECKPOINT_LABELS[item.primaryBottleneck]}
                        </Badge>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-3 font-medium text-slate-700">
                      {formatDelay(item.totalDelayMinutes)}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full ${tierColors.dot}`}
                            style={{ width: `${item.score}%` }}
                          />
                        </div>
                        <span className={`text-xs font-bold ${tierColors.text}`}>{item.score}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-xs font-medium text-slate-600">
                      {item.estimatedRecoveryMinutes > 0 ? `${item.estimatedRecoveryMinutes} min` : '—'}
                    </td>
                    <td className="py-3 pr-3">
                      <Badge className="border border-emerald-200 bg-emerald-50 text-xs text-emerald-700">
                        +{item.capacityImpact} bed
                      </Badge>
                    </td>
                    <td className="py-3 pr-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPatientId(item.id);
                        }}
                      >
                        <Eye className="mr-1 h-3 w-3" /> View
                      </Button>
                    </td>
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {!loading && limit && data && data.total > limit && (
        <div className="mt-3 text-center text-xs text-slate-500">
          Showing top {limit} of {data.total} cases
        </div>
      )}
    </Card>
  );
}
