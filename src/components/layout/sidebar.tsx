'use client';

import {
  LayoutDashboard,
  ListChecks,
  TrendingUp,
  SlidersHorizontal,
  BrainCircuit,
  Bell,
  HeartPulse,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUIStore, type ViewId } from '@/stores/ui-store';
import { useApi } from '@/hooks/use-count-up';
import { Badge } from '@/components/ui/badge';

interface NavItem {
  id: ViewId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'discharge-queue', label: 'Discharge Queue', icon: ListChecks },
  { id: 'capacity', label: 'Capacity Intelligence', icon: TrendingUp },
  { id: 'simulator', label: 'What-If Simulator', icon: SlidersHorizontal },
  { id: 'ai-insights', label: 'AI Insights', icon: BrainCircuit },
  { id: 'alerts', label: 'Alerts', icon: Bell },
];

export function Sidebar() {
  const { currentView, setCurrentView } = useUIStore();
  const { data: kpiData } = useApi<{ unackAlerts: number }>('/api/kpis');
  const alertCount = kpiData?.unackAlerts ?? 0;

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm">
            <HeartPulse className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold text-slate-900">CareBridge</div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-teal-600">AI Platform</div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id)}
                className={cn(
                  'group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                  active
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )}
              >
                <Icon className={cn('h-4 w-4', active ? 'text-teal-600' : 'text-slate-400 group-hover:text-slate-600')} />
                <span className="flex-1 text-left">{item.label}</span>
                {item.id === 'alerts' && alertCount > 0 && (
                  <Badge className="bg-red-600 text-white">{alertCount}</Badge>
                )}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-slate-200 p-4">
          <div className="rounded-xl bg-gradient-to-br from-slate-50 to-teal-50 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-700">
              Capacity Recovery
            </div>
            <div className="mt-1 text-xs text-slate-600">
              Recover the beds you already have. Don&apos;t build more.
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex border-t border-slate-200 bg-white/95 px-1 py-1.5 backdrop-blur md:hidden">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={cn(
                'flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium transition-colors',
                active ? 'text-teal-700' : 'text-slate-500'
              )}
            >
              <div className="relative">
                <Icon className={cn('h-5 w-5', active ? 'text-teal-600' : 'text-slate-400')} />
                {item.id === 'alerts' && alertCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-red-600 px-1 text-[8px] font-bold text-white">
                    {alertCount}
                  </span>
                )}
              </div>
              <span className="leading-none">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
