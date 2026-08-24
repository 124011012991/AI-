'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  SlidersHorizontal,
  RotateCcw,
  Minus,
  Plus,
  TrendingUp,
  ArrowRight,
  BrainCircuit,
  Sparkles,
  Loader2,
  ChevronDown,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { SimulationChart } from '@/components/charts/simulation-chart';
import { useDebounced } from '@/hooks/use-count-up';
import { useCountUp } from '@/hooks/use-count-up';
import { DEFAULT_SIMULATION_INPUTS, SIMULATION_PRESETS } from '@/lib/calculations/simulation';
import type { SimulationInputs, SimulationResult, AIRecommendation } from '@/types';

function Stepper({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
      <div>
        <div className="text-xs font-semibold text-slate-700">{label}</div>
        {hint && <div className="text-[10px] text-slate-400">{hint}</div>}
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onChange(Math.max(0, value - 1))}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50"
          aria-label="Decrease"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-6 text-center text-sm font-bold text-slate-900">{value}</span>
        <button
          onClick={() => onChange(value + 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50"
          aria-label="Increase"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function MetricRow({ label, before, after, unit, format }: { label: string; before: number; after: number; unit?: string; format?: (v: number) => string }) {
  const improved = after >= before;
  const fmt = format ?? ((v: number) => v.toString());
  // For "averageDelayHours" lower is better → flip polarity
  const lowerBetter = label.toLowerCase().includes('delay');
  const positive = lowerBetter ? after <= before : improved;
  return (
    <div className="flex items-center justify-between border-b border-slate-100 py-2.5 text-sm last:border-0">
      <span className="text-slate-600">{label}</span>
      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-400 line-through">{fmt(before)}{unit}</span>
        <ArrowRight className="h-3 w-3 text-slate-300" />
        <span className={`font-bold ${positive ? 'text-emerald-600' : 'text-red-600'}`}>{fmt(after)}{unit}</span>
        <Badge className={`border ${positive ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
          {positive ? '↑' : '↓'} {Math.abs(lowerBetter ? before - after : after - before).toFixed(1)}
        </Badge>
      </div>
    </div>
  );
}

export function SimulatorView() {
  const [inputs, setInputs] = useState<SimulationInputs>(DEFAULT_SIMULATION_INPUTS);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
  const [recsLoading, setRecsLoading] = useState(true);

  const debouncedInputs = useDebounced(inputs, 300);

  const runSim = useCallback(async (i: SimulationInputs) => {
    setLoading(true);
    try {
      const res = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(i),
      });
      const json = await res.json();
      if (json?.success) setResult(json.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runSim(debouncedInputs);
  }, [debouncedInputs, runSim]);

  // Fetch AI recommendations on mount
  useEffect(() => {
    setRecsLoading(true);
    fetch('/api/ai/recommend', { method: 'POST' })
      .then((r) => r.json())
      .then((j) => setRecommendations(j?.data?.recommendations ?? []))
      .catch(() => setRecommendations([]))
      .finally(() => setRecsLoading(false));
  }, []);

  const update = (k: keyof SimulationInputs, v: number) =>
    setInputs((prev) => ({ ...prev, [k]: v }));

  const improvement = result?.improvementPct ?? 0;
  const animatedImprovement = useCountUp(improvement, 700);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-5"
    >
      <div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-teal-600" />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">What-If Capacity Simulator</h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Test operational decisions before implementing them. Adjust staffing & demand to forecast capacity recovery.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* Left: controls */}
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Operational Levers
              </div>
              <div className="text-sm font-bold text-slate-900">Adjust resources & demand</div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-slate-500"
              onClick={() => setInputs(DEFAULT_SIMULATION_INPUTS)}
            >
              <RotateCcw className="mr-1 h-3 w-3" /> Reset
            </Button>
          </div>

          <div className="space-y-2">
            <Stepper label="Insurance Staff" hint="authorization reviewers" value={inputs.insuranceStaff} onChange={(v) => update('insuranceStaff', v)} />
            <Stepper label="Pharmacy Staff" hint="discharge pharmacists" value={inputs.pharmacyStaff} onChange={(v) => update('pharmacyStaff', v)} />
            <Stepper label="Additional Transport" hint="non-emergency units" value={inputs.additionalTransport} onChange={(v) => update('additionalTransport', v)} />
            <Stepper label="Billing Staff" hint="reconciliation specialists" value={inputs.billingStaff} onChange={(v) => update('billingStaff', v)} />
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Expected Discharges</span>
                <span className="font-bold text-teal-700">{inputs.expectedDischarges}</span>
              </div>
              <Slider
                value={[inputs.expectedDischarges]}
                onValueChange={(v) => update('expectedDischarges', v[0])}
                min={0}
                max={20}
                step={1}
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Emergency Demand</span>
                <span className="font-bold text-red-600">{inputs.emergencyDemand}</span>
              </div>
              <Slider
                value={[inputs.emergencyDemand]}
                onValueChange={(v) => update('emergencyDemand', v[0])}
                min={0}
                max={10}
                step={1}
              />
            </div>
          </div>

          {/* Presets */}
          <div className="mt-5">
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Preset Scenarios
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SIMULATION_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setInputs(p.inputs)}
                  className="group rounded-lg border border-slate-200 p-2 text-left transition-all hover:border-teal-300 hover:bg-teal-50/40"
                >
                  <div className="text-xs font-semibold text-slate-800 group-hover:text-teal-700">
                    {p.label}
                  </div>
                  <div className="text-[10px] text-slate-400">{p.description}</div>
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Right: results */}
        <div className="space-y-5 lg:col-span-3">
          {/* Improvement hero */}
          <Card className="overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-3">
              <div className="border-b border-slate-100 p-5 sm:border-b-0 sm:border-r">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Capacity Improvement
                </div>
                <div className={`mt-1 text-4xl font-bold ${improvement >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {improvement >= 0 ? '+' : ''}{Math.round(animatedImprovement)}%
                </div>
                <div className="mt-1 text-[10px] text-slate-500">
                  vs current state
                </div>
              </div>
              <div className="border-b border-slate-100 p-5 sm:border-b-0 sm:border-r">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Beds Recovered
                </div>
                <div className="mt-1 text-4xl font-bold text-teal-600">
                  +{result?.breakdown.netRecoveredBeds ?? 0}
                </div>
                <div className="mt-1 text-[10px] text-slate-500">
                  from bottleneck clearing
                </div>
              </div>
              <div className="p-5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  After Risk
                </div>
                <div className="mt-1">
                  {loading || !result ? (
                    <Skeleton className="h-9 w-20" />
                  ) : (
                    <Badge className={`border text-sm font-bold ${
                      result.after.capacityRisk === 'HIGH'
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : result.after.capacityRisk === 'MEDIUM'
                        ? 'border-amber-200 bg-amber-50 text-amber-700'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    }`}>
                      {result.after.capacityRisk} RISK
                    </Badge>
                  )}
                </div>
                <div className="mt-1 text-[10px] text-slate-500">
                  from {result?.before.capacityRisk ?? '—'} risk
                </div>
              </div>
            </div>
          </Card>

          {/* Before vs After comparison */}
          <Card className="p-5">
            <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Before → After Comparison
            </div>
            {loading || !result ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
              </div>
            ) : (
              <div>
                <MetricRow label="Available Beds" before={result.before.availableBeds} after={result.after.availableBeds} />
                <MetricRow label="Recoverable Beds" before={result.before.recoverableBeds} after={result.after.recoverableBeds} />
                <MetricRow label="Average Delay (hrs)" before={result.before.averageDelayHours} after={result.after.averageDelayHours} unit="h" format={(v) => v.toFixed(1)} />
                <MetricRow label="Bed Recovery Score" before={result.before.bedRecoveryScore} after={result.after.bedRecoveryScore} unit="/100" />
                <MetricRow label="Capacity Risk" before={riskValue(result.before.capacityRisk)} after={riskValue(result.after.capacityRisk)} format={(v) => riskLabel(v)} />
              </div>
            )}
          </Card>

          {/* Simulation chart */}
          <Card className="p-5">
            <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Metric Comparison Chart
            </div>
            {loading || !result ? (
              <Skeleton className="h-[300px] w-full rounded-xl" />
            ) : (
              <SimulationChart before={result.before} after={result.after} />
            )}
          </Card>

          {/* AI Action Plan */}
          <Card className="overflow-hidden border-teal-200">
            <div className="flex items-center justify-between bg-gradient-to-r from-teal-50 to-emerald-50 px-5 py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
                  <BrainCircuit className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">AI Action Plan</div>
                  <div className="text-[10px] text-slate-500">3 prioritized recommendations</div>
                </div>
              </div>
              {!recsLoading && recommendations[0]?.source && (
                <Badge className="bg-teal-600 text-white text-[10px]">
                  <Sparkles className="mr-1 h-2.5 w-2.5" />
                  {recommendations[0].source === 'ai' ? 'Z.ai' : 'Heuristic'}
                </Badge>
              )}
            </div>
            <div className="space-y-3 p-5">
              {recsLoading ? (
                Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
              ) : recommendations.length === 0 ? (
                <div className="text-sm text-slate-500">No recommendations available.</div>
              ) : (
                recommendations.map((rec) => (
                  <div key={rec.priority} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-start gap-3">
                      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                        rec.priority === 1 ? 'bg-red-500' : rec.priority === 2 ? 'bg-orange-500' : 'bg-amber-500'
                      }`}>
                        {rec.priority}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-slate-900">{rec.title}</div>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{rec.body}</p>
                        <div className="mt-2 flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                          <TrendingUp className="h-3 w-3" /> {rec.expectedImpact}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
              <Accordion type="single" collapsible>
                <AccordionItem value="why" className="rounded-lg border border-slate-200 px-3">
                  <AccordionTrigger className="text-xs font-semibold uppercase tracking-wider text-slate-500 hover:no-underline">
                    Why these actions?
                  </AccordionTrigger>
                  <AccordionContent>
                    <ul className="space-y-1.5 pt-2 text-xs text-slate-600">
                      <li>• The simulator applies scaling factors based on real bottleneck distributions.</li>
                      <li>• Each insurance staff reduces insurance delays by ~30% and average delay by ~25%.</li>
                      <li>• Additional transport reduces transport delays by ~35% per unit.</li>
                      <li>• Higher emergency demand reduces net available beds by ~30% per admission.</li>
                      <li>• Recommendations are ranked by beds recovered × speed of impact.</li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}

function riskValue(r: string): number {
  return r === 'HIGH' ? 100 : r === 'MEDIUM' ? 60 : 20;
}
function riskLabel(v: number): string {
  if (v >= 80) return 'HIGH';
  if (v >= 40) return 'MEDIUM';
  return 'LOW';
}
