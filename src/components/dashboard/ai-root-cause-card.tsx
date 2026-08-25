'use client';

import { motion } from 'framer-motion';
import { BrainCircuit, Sparkles, ArrowRight, AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useApi } from '@/hooks/use-count-up';
import { useUIStore } from '@/stores/ui-store';
import { useEffect, useState } from 'react';
import type { AIAnalysisResult, BottleneckDistributionEntry } from '@/types';
import { TIER_COLORS } from '@/types';

interface DashboardData {
  bottlenecks: BottleneckDistributionEntry[];
}

const SEVERITY_BAR_WIDTH = (sev: number) => `${Math.min(100, sev)}%`;

export function AiRootCauseCard() {
  const { data, loading } = useApi<DashboardData>('/api/bottlenecks');
  const { setCurrentView } = useUIStore();
  const [ai, setAi] = useState<AIAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setAiLoading(true);
    fetch('/api/ai/analyze', { method: 'POST' })
      .then((r) => r.json())
      .then((j) => { if (!cancelled) setAi(j?.data ?? null); })
      .catch(() => { if (!cancelled) setAi(null); })
      .finally(() => { if (!cancelled) setAiLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const top = data?.bottlenecks[0];
  const tierColors = ai ? TIER_COLORS[ai.priority] : TIER_COLORS.LOW;

  return (
    <Card className="relative h-full overflow-hidden border-slate-200 p-5">
      {/* AI gradient corner */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-gradient-to-br from-teal-100 to-emerald-100 opacity-60 blur-2xl" />
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">AI Intelligence</div>
            <div className="text-sm font-bold text-slate-900">Root Cause Analysis</div>
          </div>
        </div>
        {ai && (
          <Badge className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white">
            <Sparkles className="mr-1 h-3 w-3" /> {ai.source === 'ai' ? 'Z.ai' : 'Heuristic'}
          </Badge>
        )}
      </div>

      {/* Primary bottleneck */}
      <div className="relative mt-5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Current Primary Bottleneck
        </div>
        {loading || !data ? (
          <>
            <Skeleton className="mt-2 h-7 w-40" />
            <Skeleton className="mt-3 h-2 w-full" />
            <div className="mt-4 grid grid-cols-3 gap-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
            </div>
          </>
        ) : top ? (
          <>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xl font-bold text-slate-900">{top.label}</span>
              {ai && <Badge className={tierColors.bg + ' ' + tierColors.text}>{ai.priority}</Badge>}
            </div>
            {/* Impact bar */}
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-slate-500">
                <span>Impact severity</span>
                <span className="font-bold text-slate-700">{top.severity}/100</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: SEVERITY_BAR_WIDTH(top.severity) }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  className={top.severity >= 80 ? 'bg-red-500' : top.severity >= 60 ? 'bg-orange-500' : 'bg-amber-500'}
                />
              </div>
            </div>
            {/* Key stats */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-slate-50 p-2 text-center">
                <div className="text-lg font-bold text-slate-900">{top.delayed}</div>
                <div className="text-[10px] uppercase tracking-wide text-slate-500">delayed</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2 text-center">
                <div className="text-lg font-bold text-slate-900">{top.avgDelayHours.toFixed(1)}h</div>
                <div className="text-[10px] uppercase tracking-wide text-slate-500">avg delay</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2 text-center">
                <div className="text-lg font-bold text-slate-900">{top.bedsBlocked}</div>
                <div className="text-[10px] uppercase tracking-wide text-slate-500">beds blocked</div>
              </div>
            </div>
          </>
        ) : (
          <div className="mt-1 flex items-center gap-2 text-sm text-slate-500">
            <AlertTriangle className="h-4 w-4" /> No active bottleneck detected
          </div>
        )}
      </div>

      {/* WHY section */}
      <div className="relative mt-5 border-t border-slate-100 pt-4">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Why?</div>
        {aiLoading ? (
          <div className="mt-2 space-y-1.5">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        ) : ai ? (
          <p className="mt-1 text-sm leading-relaxed text-slate-700">{ai.rootCause}</p>
        ) : (
          <p className="mt-1 text-sm text-slate-400">AI analysis unavailable.</p>
        )}
      </div>

      {/* Recommended Action */}
      <div className="relative mt-4 rounded-lg bg-teal-50/60 p-3">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-teal-700">
          <Sparkles className="h-3 w-3" /> Recommended Action
        </div>
        {aiLoading ? (
          <div className="mt-2 space-y-1.5">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        ) : ai ? (
          <>
            <p className="mt-1 text-sm leading-relaxed text-slate-800">{ai.recommendedAction}</p>
            {ai.expectedBenefit && (
              <div className="mt-2 rounded-md bg-white/70 px-2 py-1 text-xs font-medium text-teal-800">
                ✓ {ai.expectedBenefit}
              </div>
            )}
          </>
        ) : (
          <p className="mt-1 text-sm text-slate-400">No recommendation available.</p>
        )}
      </div>

      <Button
        onClick={() => setCurrentView('discharge-queue')}
        className="relative mt-4 w-full bg-slate-900 text-white hover:bg-slate-800"
      >
        View affected patients
        <ArrowRight className="ml-2 h-4 w-4" />
      </Button>
    </Card>
  );
}
