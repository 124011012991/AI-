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
import type { BottleneckDistributionEntry } from '@/types';

const COLOR_BY_SEVERITY = (severity: number) => {
  if (severity >= 80) return '#dc2626'; // red-600
  if (severity >= 60) return '#f97316'; // orange-500
  if (severity >= 40) return '#f59e0b'; // amber-500
  return '#64748b'; // slate-500
};

interface BottleneckChartProps {
  data: BottleneckDistributionEntry[];
  onBarClick?: (type: BottleneckDistributionEntry['type']) => void;
  activeType?: string | null;
}

export function BottleneckChart({ data, onBarClick, activeType }: BottleneckChartProps) {
  if (!data || data.length === 0) {
    return <div className="flex h-[280px] items-center justify-center text-sm text-slate-400">No bottleneck data</div>;
  }
  const chartData = data.map((d) => ({
    ...d,
    color: COLOR_BY_SEVERITY(d.severity),
    shortLabel: d.label.length > 14 ? d.label.slice(0, 13) + '…' : d.label,
  }));

  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 4, right: 32, bottom: 4, left: 8 }}
          barCategoryGap={10}
        >
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="shortLabel"
            width={110}
            tick={{ fontSize: 12, fill: '#475569' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(15, 118, 110, 0.06)' }}
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #e2e8f0',
              fontSize: 12,
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
            }}
            formatter={(v: number, _name, props) => {
              const d = props?.payload as BottleneckDistributionEntry;
              return [
                `${v} delayed · ${d?.avgDelayHours?.toFixed(1) ?? 0}h avg · ${d?.bedsBlocked ?? 0} beds`,
                'Delays',
              ];
            }}
          />
          <Bar dataKey="delays" radius={[0, 6, 6, 0]} onClick={(d) => onBarClick?.(d.type)} cursor="pointer">
            {chartData.map((entry) => (
              <Cell
                key={entry.type}
                fill={entry.color}
                opacity={activeType && activeType !== entry.type ? 0.4 : 1}
              />
            ))}
            <LabelList dataKey="delays" position="right" style={{ fontSize: 12, fontWeight: 600, fill: '#0f172a' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
