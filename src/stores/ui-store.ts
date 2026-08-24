'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CheckpointType } from '@/types';

export type ViewId =
  | 'overview'
  | 'discharge-queue'
  | 'capacity'
  | 'simulator'
  | 'ai-insights'
  | 'alerts';

interface UIState {
  // Auth
  isAuthenticated: boolean;
  setAuthenticated: (v: boolean) => void;
  // Navigation
  currentView: ViewId;
  setCurrentView: (v: ViewId) => void;
  // Patient drawer
  selectedPatientId: string | null;
  setSelectedPatientId: (id: string | null) => void;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  // Filters
  selectedBottleneckFilter: CheckpointType | null;
  setBottleneckFilter: (b: CheckpointType | null) => void;
  selectedDepartmentFilter: string | null;
  setDepartmentFilter: (code: string | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      setAuthenticated: (v) => set({ isAuthenticated: v }),
      currentView: 'overview',
      setCurrentView: (v) => set({ currentView: v }),
      selectedPatientId: null,
      setSelectedPatientId: (id) => set({ selectedPatientId: id, drawerOpen: id !== null }),
      drawerOpen: false,
      setDrawerOpen: (v) =>
        set((s) => ({ drawerOpen: v, selectedPatientId: v ? s.selectedPatientId : null })),
      selectedBottleneckFilter: null,
      setBottleneckFilter: (b) => set({ selectedBottleneckFilter: b }),
      selectedDepartmentFilter: null,
      setDepartmentFilter: (code) => set({ selectedDepartmentFilter: code }),
      searchQuery: '',
      setSearchQuery: (q) => set({ searchQuery: q }),
    }),
    {
      name: 'carebridge-ui',
      partialize: (state) => ({ isAuthenticated: state.isAuthenticated }),
    }
  )
);
