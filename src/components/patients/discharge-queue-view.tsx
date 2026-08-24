'use client';

import { motion } from 'framer-motion';
import { PatientTable } from '@/components/patients/patient-table';

export function DischargeQueueView() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-5"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Discharge Queue</h1>
        <p className="text-sm text-slate-500">
          All active discharge cases, ranked by recovery priority. Filter, search, and triage.
        </p>
      </div>
      <PatientTable limit={undefined} title="All Discharge Cases" />
    </motion.div>
  );
}
