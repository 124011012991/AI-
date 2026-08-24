'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ForecastPoint } from '@/types';

interface CapacityForecastChartProps {
  points: ForecastPoint[];
  criticalThreshold?: number;
}

// Build a denser, smooth 24h series from the 4 forecast anchor points.
function buildSeries(points: ForecastPoint[]) {
  if (points.length === 0) return [];
  const series: Array<{ hour: number; current: number; predicted: number; recoverable: number; predictedRecoverable: number }> = [];
  // Anchor hours: 0 (now), 2, 6, 12, 24
  const anchors = [
    { h: 0, a: points[0].availableBeds, p: points[0].availableBeds, r: points[0].recoverableBeds, pr: points[0].recoverableBeds },
    ...points.map((p) => ({ h: p.hourOffset, a: p.availableBeds, p: p.predictedAvailableBeds, r: p.recoverableBeds, pr: p.predictedRecoverableBeds })),
  ];
  // Linearly interpolate at every hour for a smooth curve
  for (let i = 0; i < anchors.length - 1; i++) {
    const cur = anchors[i];
    const next = anchors[i + 1];
    for (let h = cur.h; h < next.h; h++) {
      const f = (h - cur.h) / (next.h - cur.h);
      series.push({
        hour: h,
        current: cur.a,
        predicted: Math.round(cur.p + (next.p - cur.p) * f),
        recoverable: cur.r,
        predictedRecoverable: Math.round(cur.pr + (next.pr - cur.pr) * f),
      });
    }
  }
  const last = anchors[anchors.length - 1];
  series.push({ hour: last.h, current: last.a, predicted: last.p, recoverable: last.r, predictedRecoverable: last.pr });
  return series;
}

export function CapacityForecastChart({ points, criticalThreshold = 5 }: CapacityForecastChartProps) {
  if (!points || points.length === 0) {
    return <div className="flex h-[300px] items-center justify-center text-sm text-slate-400">No forecast data</div>;
  }
  const series = buildSeries(points);
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 10, right: 16, bottom: 0, left: -8 }}>
          <defs>
            <linearGradient id="predicted-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d9488" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#0d9488" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="current-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#64748b" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#64748b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis
            dataKey="hour"
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(h) => (h === 0 ? 'now' : `+${h}h`)}
            ticks={[0, 2, 6, 12, 18, 24]}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #e2e8f0',
              fontSize: 12,
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
            }}
            labelFormatter={(h) => (h === 0 ? 'Now' : `In ${h} hours`)}
          />
          <ReferenceLine y={criticalThreshold} stroke="#dc2626" strokeDasharray="6 4" strokeWidth={1.5}
            label={{ value: 'Critical', position: 'insideTopRight', fill: '#dc2626', fontSize: 10, fontWeight: 600 }} />
          <Area
            type="monotone"
            dataKey="current"
            stroke="#64748b"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            fill="url(#current-grad)"
            name="Current Capacity"
          />
          <Area
            type="monotone"
            dataKey="predicted"
            stroke="#0d9488"
            strokeWidth={2.5}
            fill="url(#predicted-grad)"
            name="Predicted Capacity"
          />
          <Line type="monotone" dataKey="predictedRecoverable" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="3 3" dot={false} name="Predicted Recoverable" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
