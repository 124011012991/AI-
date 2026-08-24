'use client';

import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Sparkline } from '@/components/charts/sparkline';
import { useCountUp } from '@/hooks/use-count-up';
import { cn } from '@/lib/utils';
import type { CapacityRisk } from '@/types';

interface KpiCardProps {
  title: string;
  value: number;
  unit?: string;
  decimals?: number;
  trend?: number; // percentage
  sparkline?: number[];
  color?: string; // hex
  highlight?: boolean;
  riskBadge?: CapacityRisk;
  subtitle?: string;
  loading?: boolean;
}

const TREND_COLOR = (t: number, invert = false) => {
  // For metrics like delay, lower is better → invert
  const positive = invert ? t < 0 : t > 0;
  return positive ? 'text-emerald-600' : 'text-red-600';
};

const RISK_STYLE: Record<CapacityRisk, { bg: string; text: string; label: string }> = {
  HIGH: { bg: 'bg-red-50 border-red-200', text: 'text-red-700', label: 'HIGH RISK' },
  MEDIUM: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', label: 'MEDIUM RISK' },
  LOW: { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', label: 'LOW RISK' },
};

export function KpiCard({
  title,
  value,
  unit,
  decimals = 0,
  trend,
  sparkline,
  color = '#0d9488',
  highlight = false,
  riskBadge,
  subtitle,
  loading = false,
  invertTrend = false,
}: KpiCardProps & { invertTrend?: boolean }) {
  const animated = useCountUp(value, 700);
  const display = decimals > 0 ? animated.toFixed(decimals) : Math.round(animated).toString();

  if (loading) {
    return (
      <Card className={cn('p-5', highlight && 'border-teal-200 ring-1 ring-teal-100')}>
        <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
        <div className="mt-3 h-8 w-16 animate-pulse rounded bg-slate-200" />
        <div className="mt-3 h-6 w-24 animate-pulse rounded bg-slate-100" />
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card
        className={cn(
          'relative overflow-hidden p-5 transition-all hover:shadow-md',
          highlight && 'border-teal-200 ring-1 ring-teal-100'
        )}
      >
        {highlight && (
          <div className="absolute right-3 top-3 rounded-full bg-teal-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-teal-700">
            Key Metric
          </div>
        )}
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </div>
        <div className="mt-2 flex items-end gap-1.5">
          <span className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {display}
          </span>
          {unit && <span className="pb-1 text-sm font-medium text-slate-500">{unit}</span>}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            {trend !== undefined && (
              <span className={cn('flex items-center gap-0.5 font-semibold', TREND_COLOR(trend, invertTrend))}>
                {trend >= 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                {Math.abs(trend).toFixed(1)}%
              </span>
            )}
            {subtitle && <span className="text-slate-500">{subtitle}</span>}
          </div>
          {riskBadge && (
            <span className={cn('rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', RISK_STYLE[riskBadge].bg, RISK_STYLE[riskBadge].text)}>
              {RISK_STYLE[riskBadge].label}
            </span>
          )}
        </div>
        {sparkline && sparkline.length > 0 && (
          <div className="mt-3 -mb-1">
            <Sparkline data={sparkline} color={color} />
          </div>
        )}
      </Card>
    </motion.div>
  );
}
