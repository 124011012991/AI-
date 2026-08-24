'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  AlertOctagon,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  Check,
  ExternalLink,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useApi } from '@/hooks/use-count-up';
import { toast } from 'sonner';
import type { AlertModel, Severity } from '@/types';
import { SEVERITY_COLORS } from '@/types';

interface AlertResponse {
  items: (AlertModel & { dischargeCase?: { patient: { patientCode: string; department: { name: string } } } })[];
  counts: {
    total: number;
    critical: number;
    high: number;
    warning: number;
    info: number;
    unacknowledged: number;
  };
}

const SEVERITY_ICONS: Record<Severity, React.ComponentType<{ className?: string }>> = {
  CRITICAL: AlertOctagon,
  HIGH: AlertTriangle,
  WARNING: AlertCircle,
  INFO: Info,
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return `${Math.floor(diff / 60000)}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function AlertsView() {
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const url = severityFilter === 'all' ? '/api/alerts' : `/api/alerts?severity=${severityFilter}`;
  const { data, loading, refetch } = useApi<AlertResponse>(url);

  const ackAlert = async (id: string) => {
    try {
      await fetch(`/api/alerts/${id}/ack`, { method: 'PATCH' });
      toast.success('Alert acknowledged');
      refetch();
    } catch {
      toast.error('Failed to acknowledge alert');
    }
  };

  const ackAll = async () => {
    if (!data) return;
    const unack = data.items.filter((a) => !a.acknowledged);
    await Promise.all(unack.map((a) => fetch(`/api/alerts/${a.id}/ack`, { method: 'PATCH' })));
    toast.success(`${unack.length} alerts acknowledged`);
    refetch();
  };

  const counts = data?.counts;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-teal-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Alert Center</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Active operational alerts across capacity, bottlenecks, and discharge workflow.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-8"
          onClick={ackAll}
          disabled={!counts || counts.unacknowledged === 0}
        >
          <Check className="mr-1 h-3.5 w-3.5" /> Mark all as read
        </Button>
      </div>

      {/* Severity filter tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All', count: counts?.total },
          { id: 'CRITICAL', label: 'Critical', count: counts?.critical, color: 'text-red-600' },
          { id: 'HIGH', label: 'High', count: counts?.high, color: 'text-orange-600' },
          { id: 'WARNING', label: 'Warning', count: counts?.warning, color: 'text-amber-600' },
          { id: 'INFO', label: 'Info', count: counts?.info, color: 'text-teal-600' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSeverityFilter(tab.id)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              severityFilter === tab.id
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`rounded-full px-1.5 text-[10px] font-bold ${
                severityFilter === tab.id ? 'bg-white/20' : 'bg-slate-100'
              } ${severityFilter !== tab.id ? tab.color : ''}`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Alerts list */}
      {loading || !data ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
        </div>
      ) : data.items.length === 0 ? (
        <Card className="p-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <p className="mt-2 text-sm font-semibold text-slate-900">All clear!</p>
          <p className="text-xs text-slate-500">No alerts match the current filter.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {data.items.map((alert) => {
            const sev = alert.severity as Severity;
            const colors = SEVERITY_COLORS[sev];
            const Icon = SEVERITY_ICONS[sev];
            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
              >
                <Card className={`overflow-hidden border-l-4 ${colors.border} ${alert.acknowledged ? 'opacity-60' : ''}`}>
                  <div className="flex items-start gap-3 p-4">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${colors.bg} ${colors.text}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className={`border ${colors.bg} ${colors.text} ${colors.border} text-[10px]`}>
                          {alert.severity}
                        </Badge>
                        <span className="text-sm font-bold text-slate-900">{alert.title}</span>
                        <span className="text-xs text-slate-400">· {timeAgo(alert.createdAt)}</span>
                        {alert.acknowledged && (
                          <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700">
                            <CheckCircle2 className="mr-1 h-2.5 w-2.5" /> Acknowledged
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{alert.message}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs">
                          <Badge variant="outline" className="border-slate-200 bg-slate-50 text-[10px] text-slate-600">
                            {alert.category}
                          </Badge>
                          {alert.dischargeCase && (
                            <span className="flex items-center gap-1 text-slate-500">
                              <ExternalLink className="h-3 w-3" />
                              {alert.dischargeCase.patient.patientCode} · {alert.dischargeCase.patient.department.name}
                            </span>
                          )}
                        </div>
                        {!alert.acknowledged && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-teal-700 hover:bg-teal-50"
                            onClick={() => ackAlert(alert.id)}
                          >
                            Mark as read
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
