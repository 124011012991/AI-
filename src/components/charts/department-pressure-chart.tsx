'use client';

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  LabelList,
} from 'recharts';
import type { DepartmentPressure } from '@/types';

interface DepartmentPressureChartProps {
  data: DepartmentPressure[];
  onBarClick?: (code: string) => void;
  activeCode?: string | null;
}

const COLOR_BY_PRESSURE = (p: number) => {
  if (p >= 70) return '#dc2626';
  if (p >= 50) return '#f97316';
  if (p >= 30) return '#f59e0b';
  return '#0d9488';
};

export function DepartmentPressureChart({ data, onBarClick, activeCode }: DepartmentPressureChartProps) {
  if (!data || data.length === 0) {
    return <div className="flex h-[240px] items-center justify-center text-sm text-slate-400">No department data</div>;
  }
  const chartData = data.map((d) => ({ ...d, color: COLOR_BY_PRESSURE(d.recoveryPressure) }));
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 32, bottom: 4, left: 8 }} barCategoryGap={10}>
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis
            type="category"
            dataKey="code"
            width={50}
            tick={{ fontSize: 12, fill: '#475569' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(15, 118, 110, 0.06)' }}
            contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
            formatter={(v: number, _n, props) => {
              const d = props?.payload as DepartmentPressure;
              return [`${v} pressure · ${d.recoverableBeds} recoverable · ${d.availableBeds} available`, d.name];
            }}
          />
          <Bar dataKey="recoveryPressure" radius={[0, 6, 6, 0]} onClick={(d) => onBarClick?.(d.code)} cursor="pointer">
            {chartData.map((entry) => (
              <Cell
                key={entry.code}
                fill={entry.color}
                opacity={activeCode && activeCode !== entry.code ? 0.4 : 1}
              />
            ))}
            <LabelList dataKey="recoveryPressure" position="right" style={{ fontSize: 12, fontWeight: 600, fill: '#0f172a' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
