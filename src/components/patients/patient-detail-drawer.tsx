'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  CheckCircle2,
  AlertCircle,
  XCircle,
  Clock,
  Bed,
  BrainCircuit,
  Sparkles,
  TrendingUp,
  Loader2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { RecoveryGauge } from '@/components/charts/recovery-gauge';
import { useUIStore } from '@/stores/ui-store';
import { useApi } from '@/hooks/use-count-up';
import { CHECKPOINT_LABELS, TIER_COLORS } from '@/types';
import type {
  DischargeCaseModel,
  PatientModel,
  BedModel,
  DepartmentModel,
  CheckpointModel,
  TimelineEventModel,
  RecoveryScoreModel,
  CheckpointType,
  CheckpointStatus,
  ScoreFactor,
  AIAnalysisResult,
} from '@/types';

interface DetailResponse {
  dischargeCase: DischargeCaseModel & {
    patient: PatientModel & { department: DepartmentModel; bed: BedModel | null };
    department: DepartmentModel;
    checkpoints: CheckpointModel[];
    timeline: TimelineEventModel[];
    recoveryScore: RecoveryScoreModel | null;
  };
}

function formatTimeAgo(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return `${Math.floor(diff / 60000)}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDelay(min: number): string {
  if (min <= 0) return '—';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

function CheckpointIcon({ status }: { status: CheckpointStatus }) {
  if (status === 'COMPLETED') return <CheckCircle2 className="h-5 w-5 text-emerald-500" />;
  if (status === 'DELAYED') return <XCircle className="h-5 w-5 text-red-500" />;
  return <AlertCircle className="h-5 w-5 text-amber-500" />;
}

const CHECKPOINT_CARD_STYLE: Record<CheckpointStatus, string> = {
  COMPLETED: 'border-emerald-100 bg-emerald-50/40',
  DELAYED: 'border-red-200 bg-red-50/60',
  PENDING: 'border-amber-100 bg-amber-50/40',
};

export function PatientDetailDrawer() {
  const { selectedPatientId, drawerOpen, setDrawerOpen } = useUIStore();
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const url = selectedPatientId ? `/api/discharges/${selectedPatientId}` : null;
  const { data, loading } = useApi<DetailResponse>(url);

  // Fetch AI recommendation when patient changes
  useEffect(() => {
    if (!selectedPatientId) {
      setAiAnalysis(null);
      return;
    }
    setAiLoading(true);
    fetch('/api/ai/analyze', { method: 'POST' })
      .then((r) => r.json())
      .then((j) => setAiAnalysis(j?.data ?? null))
      .catch(() => setAiAnalysis(null))
      .finally(() => setAiLoading(false));
  }, [selectedPatientId]);

  const dc = data?.dischargeCase;
  const rs = dc?.recoveryScore;
  const factors: ScoreFactor[] = rs ? JSON.parse(rs.factors) : [];
  const primaryBottleneck = dc?.primaryBottleneck;
  const patientCodeNum = dc?.patient.patientCode.replace('P-', '');

  return (
    <Sheet open={drawerOpen} onOpenChange={(o) => setDrawerOpen(o)}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto p-0 sm:max-w-[640px]"
      >
        <SheetHeader className="border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center justify-between pr-6">
            <div>
              <SheetTitle className="text-base font-bold text-slate-900">
                PATIENT #{patientCodeNum ?? '—'}
              </SheetTitle>
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                {dc?.patient.bed && (
                  <span className="flex items-center gap-1">
                    <Bed className="h-3 w-3" /> {dc.patient.bed.bedNumber}
                  </span>
                )}
                <Badge variant="outline" className="border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-700">
                  {dc?.department.name ?? ''}
                </Badge>
              </div>
            </div>
            {dc?.patient && (
              <div className="text-right text-xs text-slate-500">
                <div className="font-semibold text-slate-700">{dc.patient.name}</div>
                <div>{dc.patient.age}y · {dc.patient.gender}</div>
              </div>
            )}
          </div>
        </SheetHeader>

        {loading || !dc ? (
          <div className="space-y-4 p-6">
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
        ) : (
          <div className="space-y-5 px-6 py-5">
            {/* Discharge readiness */}
            <Card className="p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Discharge Readiness
                </span>
                <Badge className="bg-teal-50 text-teal-700">{dc.status === 'COMPLETED' ? 'Completed' : 'Ready'}</Badge>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: dc.status === 'COMPLETED' ? '100%' : '90%' }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-teal-500 to-emerald-500"
                />
              </div>
              <div className="mt-2 text-xs text-slate-500">
                Marked ready {formatTimeAgo(dc.dischargeReadyAt)}
              </div>
            </Card>

            {/* Score + delay + recovery summary */}
            <div className="grid grid-cols-3 gap-3">
              <Card className="flex flex-col items-center justify-center p-4">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Current Delay
                </div>
                <div className="mt-1 text-2xl font-bold text-slate-900">
                  {formatDelay(dc.totalDelayMinutes).split(' ')[0]}
                </div>
                <div className="text-[10px] text-slate-500">
                  {dc.totalDelayMinutes > 0 ? `${Math.floor(dc.totalDelayMinutes / 60)}h ${dc.totalDelayMinutes % 60}m total` : 'No delay'}
                </div>
              </Card>
              <Card className="flex flex-col items-center justify-center p-4">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Recovery Score
                </div>
                {rs ? (
                  <RecoveryGauge score={rs.score} tier={rs.tier} size={88} />
                ) : (
                  <Skeleton className="h-16 w-16 rounded-full" />
                )}
              </Card>
              <Card className="flex flex-col items-center justify-center p-4">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Est. Recovery
                </div>
                <div className="mt-1 flex items-center gap-1 text-2xl font-bold text-emerald-600">
                  <Clock className="h-4 w-4" />
                  {rs?.estimatedRecoveryMinutes ?? 0}
                </div>
                <div className="text-[10px] text-slate-500">minutes</div>
              </Card>
            </div>

            {/* Capacity gain */}
            <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-2.5">
              <span className="text-xs font-semibold text-emerald-800">
                Potential Capacity Gain
              </span>
              <Badge className="border border-emerald-200 bg-white text-emerald-700">
                +1 bed recoverable
              </Badge>
            </div>

            {/* Primary bottleneck */}
            {primaryBottleneck && (
              <Card className="border-red-200 bg-red-50/40 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-red-600">
                      Primary Bottleneck
                    </div>
                    <div className="mt-0.5 text-base font-bold text-slate-900">
                      {CHECKPOINT_LABELS[primaryBottleneck as CheckpointType]}
                    </div>
                  </div>
                  <AlertCircle className="h-6 w-6 text-red-500" />
                </div>
              </Card>
            )}

            {/* Checkpoints grid */}
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Checkpoints · 7-step discharge workflow
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {dc.checkpoints.map((cp) => (
                  <Card key={cp.id} className={`border p-3 ${CHECKPOINT_CARD_STYLE[cp.status as CheckpointStatus]}`}>
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs font-semibold text-slate-900">
                          {CHECKPOINT_LABELS[cp.type as CheckpointType]}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-500">
                          {cp.status === 'COMPLETED'
                            ? `Completed ${cp.completedAt ? formatTimeAgo(cp.completedAt) : ''}`
                            : cp.status === 'DELAYED'
                            ? `Delayed ${formatDelay(cp.delayMinutes)}`
                            : 'Pending'}
                        </div>
                      </div>
                      <CheckpointIcon status={cp.status as CheckpointStatus} />
                    </div>
                    {cp.status === 'DELAYED' && cp.delayMinutes > 0 && (
                      <div className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-red-600">
                        <Clock className="h-3 w-3" />
                        {formatDelay(cp.delayMinutes)} delay · severity {cp.severity}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </div>

            {/* Score breakdown */}
            {factors.length > 0 && (
              <Accordion type="single" collapsible>
                <AccordionItem value="breakdown" className="rounded-xl border border-slate-200 px-4">
                  <AccordionTrigger className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:no-underline">
                    Score Breakdown · how the {rs?.score}/100 was computed
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2 pt-2">
                      {factors.map((f, i) => (
                        <div key={i} className="flex items-center justify-between text-xs">
                          <span className="text-slate-600">{f.label}</span>
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full bg-teal-500"
                                style={{ width: `${(f.points / 25) * 100}%` }}
                              />
                            </div>
                            <span className="w-8 text-right font-semibold text-slate-900">+{f.points}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            )}

            {/* Capacity Recovery Timeline */}
            <div>
              <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Capacity Recovery Timeline
              </div>
              <div className="relative space-y-3 border-l-2 border-slate-100 pl-5">
                {dc.timeline.map((ev) => (
                  <div key={ev.id} className="relative">
                    <span
                      className={`absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-white ${
                        ev.isDelay ? 'bg-red-500' : 'bg-teal-500'
                      }`}
                    />
                    <div className={`text-xs ${ev.isDelay ? 'font-semibold text-red-700' : 'text-slate-700'}`}>
                      {ev.event}
                    </div>
                    <div className="text-[10px] text-slate-400">{formatTime(ev.timestamp)}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Recommended Action */}
            <Card className="overflow-hidden border-teal-200">
              <div className="flex items-center justify-between bg-gradient-to-r from-teal-50 to-emerald-50 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
                    <BrainCircuit className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-900">AI Recommended Action</span>
                </div>
                {aiAnalysis && (
                  <Badge className="bg-teal-600 text-white text-[10px]">
                    <Sparkles className="mr-1 h-2.5 w-2.5" />
                    {aiAnalysis.source === 'ai' ? 'Z.ai' : 'Heuristic'}
                  </Badge>
                )}
              </div>
              <div className="p-4">
                {aiLoading ? (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Analyzing patient case…
                  </div>
                ) : aiAnalysis ? (
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">Recommended Action</div>
                      <p className="mt-0.5 leading-relaxed text-slate-700">{aiAnalysis.recommendedAction}</p>
                    </div>
                    {aiAnalysis.expectedBenefit && (
                      <div className="flex items-start gap-1.5 rounded-md bg-emerald-50 p-2">
                        <TrendingUp className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                        <span className="text-emerald-800">{aiAnalysis.expectedBenefit}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500">AI analysis unavailable. Use the AI Insights tab for detailed recommendations.</div>
                )}
              </div>
            </Card>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
