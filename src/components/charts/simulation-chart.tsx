'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface SimulationChartProps {
  before: { availableBeds: number; recoverableBeds: number; averageDelayHours: number; bedRecoveryScore: number };
  after: { availableBeds: number; recoverableBeds: number; averageDelayHours: number; bedRecoveryScore: number };
}

const METRICS = [
  { key: 'availableBeds', label: 'Available', color: '#10b981' },
  { key: 'recoverableBeds', label: 'Recoverable', color: '#f59e0b' },
  { key: 'averageDelayHours', label: 'Avg Delay (h)', color: '#f97316' },
  { key: 'bedRecoveryScore', label: 'Recovery Score', color: '#0d9488' },
] as const;

export function SimulationChart({ before, after }: SimulationChartProps) {
  const data = METRICS.map((m) => ({
    metric: m.label,
    Before: (before as any)[m.key],
    After: (after as any)[m.key],
  }));
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={36} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
            formatter={(v: number) => v.toLocaleString()}
          />
          <Legend
            wrapperStyle={{ fontSize: 12 }}
            iconType="circle"
            iconSize={8}
          />
          <Bar dataKey="Before" fill="#94a3b8" radius={[4, 4, 0, 0]} />
          <Bar dataKey="After" radius={[4, 4, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={METRICS[i].color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
