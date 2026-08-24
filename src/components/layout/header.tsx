'use client';

import { Bell, ChevronDown, Search, Building2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Avatar,
  AvatarFallback,
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useUIStore } from '@/stores/ui-store';
import { useApi } from '@/hooks/use-count-up';

export function Header() {
  const { setCurrentView } = useUIStore();
  const { data: kpiData } = useApi<{ unackAlerts: number }>('/api/kpis');
  const alertCount = kpiData?.unackAlerts ?? 0;
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-6">
      <div className="hidden flex-1 items-center md:flex">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
            <Building2 className="h-4 w-4 text-teal-600" />
            <span className="hidden sm:inline">Metropolitan General Hospital</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-72">
            <DropdownMenuLabel>Switch Hospital</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="bg-teal-50 text-teal-700">
              <Building2 className="mr-2 h-4 w-4" /> Metropolitan General Hospital
              <Badge className="ml-auto bg-teal-600 text-white">Current</Badge>
            </DropdownMenuItem>
            <DropdownMenuItem className="text-slate-400" disabled>
              <Building2 className="mr-2 h-4 w-4" /> St. Mary&apos;s Medical Center
            </DropdownMenuItem>
            <DropdownMenuItem className="text-slate-400" disabled>
              <Building2 className="mr-2 h-4 w-4" /> Riverside Health System
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-1 items-center justify-center md:justify-end md:gap-3">
        <button
          onClick={() => setCurrentView('alerts')}
          className="relative hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 sm:flex"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {alertCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
              {alertCount}
            </span>
          )}
        </button>
        <div className="hidden rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 lg:block">
          {today}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-50">
            <Avatar className="h-8 w-8 border border-teal-100">
              <AvatarFallback className="bg-gradient-to-br from-teal-500 to-emerald-600 text-xs font-semibold text-white">
                DR
              </AvatarFallback>
            </Avatar>
            <div className="hidden text-left leading-tight md:block">
              <div className="text-xs font-semibold text-slate-900">Dr. Reyes</div>
              <div className="text-[10px] text-slate-500">Capacity Director</div>
            </div>
            <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 md:block" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Dr. Elena Reyes</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuItem>Help &amp; Support</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-red-600"
              onClick={() => useUIStore.getState().setAuthenticated(false)}
            >
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
