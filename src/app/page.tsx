'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUIStore } from '@/stores/ui-store';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { LoginScreen } from '@/components/layout/login-screen';
import { OverviewView } from '@/components/dashboard/overview-view';
import { DischargeQueueView } from '@/components/patients/discharge-queue-view';
import { CapacityView } from '@/components/capacity/capacity-view';
import { SimulatorView } from '@/components/simulator/simulator-view';
import { AiInsightsView } from '@/components/ai/ai-insights-view';
import { AlertsView } from '@/components/alerts/alerts-view';
import { PatientDetailDrawer } from '@/components/patients/patient-detail-drawer';

export default function Home() {
  const { isAuthenticated, currentView } = useUIStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Avoid hydration mismatch: render nothing until mounted
  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm text-slate-400">Loading CareBridge AI…</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 px-4 pb-24 pt-5 md:px-6 md:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              {currentView === 'overview' && <OverviewView />}
              {currentView === 'discharge-queue' && <DischargeQueueView />}
              {currentView === 'capacity' && <CapacityView />}
              {currentView === 'simulator' && <SimulatorView />}
              {currentView === 'ai-insights' && <AiInsightsView />}
              {currentView === 'alerts' && <AlertsView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <PatientDetailDrawer />
    </div>
  );
}
