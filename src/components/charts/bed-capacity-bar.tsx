'use client';

interface Segment {
  label: string;
  count: number;
  color: string; // bg tailwind class
}

interface BedCapacityBarProps {
  segments: Segment[];
  total: number;
}

export function BedCapacityBar({ segments, total }: BedCapacityBarProps) {
  return (
    <div className="w-full">
      <div className="flex h-10 w-full overflow-hidden rounded-lg">
        {segments.map((s) => {
          const pct = total > 0 ? (s.count / total) * 100 : 0;
          if (pct === 0) return null;
          return (
            <div
              key={s.label}
              className={`${s.color} flex items-center justify-center transition-all duration-500`}
              style={{ width: `${pct}%` }}
              title={`${s.label}: ${s.count} (${pct.toFixed(0)}%)`}
            >
              {pct >= 8 && (
                <span className="text-xs font-semibold text-white">{s.count}</span>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center gap-1.5">
            <span className={`inline-block h-2.5 w-2.5 rounded-sm ${s.color}`} />
            <span className="text-slate-600">{s.label}</span>
            <span className="font-semibold text-slate-900">{s.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
