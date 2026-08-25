'use client';

import { Card } from '@/components/ui/card';
import { BottleneckChart } from '@/components/charts/bottleneck-chart';
import { useApi } from '@/hooks/use-count-up';
import { Skeleton } from '@/components/ui/skeleton';
import { useUIStore } from '@/stores/ui-store';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';
import type { BottleneckDistributionEntry } from '@/types';

interface Response {
  bottlenecks: BottleneckDistributionEntry[];
}

const SEVERITY_COLOR = (s: number) =>
  s >= 80 ? 'text-red-600 bg-red-50' : s >= 60 ? 'text-orange-600 bg-orange-50' : s >= 40 ? 'text-amber-600 bg-amber-50' : 'text-slate-600 bg-slate-50';

export function BottleneckChartCard() {
  const { data, loading } = useApi<Response>('/api/bottlenecks');
  const { selectedBottleneckFilter, setBottleneckFilter, setCurrentView } = useUIStore();

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Discharge Bottleneck Distribution
          </div>
          <div className="mt-0.5 text-sm font-bold text-slate-900">
            Delays by checkpoint type · click to filter
          </div>
        </div>
        {selectedBottleneckFilter && (
          <button
            onClick={() => setBottleneckFilter(null)}
            className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
          >
            Filter: {selectedBottleneckFilter}
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
      <div className="mt-4">
        {loading || !data ? (
          <Skeleton className="h-[320px] w-full rounded-xl" />
        ) : (
          <BottleneckChart
            data={data.bottlenecks}
            activeType={selectedBottleneckFilter}
            onBarClick={(type) => {
              setBottleneckFilter(selectedBottleneckFilter === type ? null : type);
              setCurrentView('discharge-queue');
            }}
          />
        )}
      </div>
      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
        {data?.bottlenecks.slice(0, 4).map((b) => (
          <Badge
            key={b.type}
            className={`border-transparent ${SEVERITY_COLOR(b.severity)}`}
          >
            {b.label}: {b.delays}
          </Badge>
        ))}
      </div>
    </Card>
  );
}
