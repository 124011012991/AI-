// CareBridge AI — Shared TypeScript types
// These mirror Prisma models + computed analytics shapes used across API/UI.

// ===== Enums (string unions for type safety) =====
export type BedType = 'ICU' | 'GENERAL' | 'PRIVATE' | 'WARD';
export type BedStatus = 'AVAILABLE' | 'OCCUPIED' | 'RECOVERABLE' | 'CLEANING';
export type CheckpointType =
  | 'LAB'
  | 'PHARMACY'
  | 'INSURANCE'
  | 'TRANSPORT'
  | 'DOCTOR'
  | 'FAMILY'
  | 'BILLING';
export type CheckpointStatus = 'COMPLETED' | 'PENDING' | 'DELAYED';
export type DischargeStatus = 'PENDING' | 'COMPLETED';
export type Tier = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type Severity = 'CRITICAL' | 'HIGH' | 'WARNING' | 'INFO';
export type CapacityRisk = 'HIGH' | 'MEDIUM' | 'LOW';

// ===== Domain models =====
export interface DepartmentModel {
  id: string;
  code: string;
  name: string;
  bedDemand: number;
  totalBeds: number;
}

export interface BedModel {
  id: string;
  bedNumber: string;
  bedType: BedType;
  departmentId: string;
  status: BedStatus;
}

export interface PatientModel {
  id: string;
  patientCode: string;
  name: string;
  age: number;
  gender: string;
  departmentId: string;
  bedId: string | null;
  admissionDate: string;
  dischargeReady: boolean;
  dischargeReadyAt: string | null;
}

export interface CheckpointModel {
  id: string;
  dischargeCaseId: string;
  type: CheckpointType;
  status: CheckpointStatus;
  requestedAt: string;
  completedAt: string | null;
  delayMinutes: number;
  severity: number;
  metadata: string | null;
}

export interface TimelineEventModel {
  id: string;
  dischargeCaseId: string;
  event: string;
  timestamp: string;
  isDelay: boolean;
}

export interface DischargeCaseModel {
  id: string;
  patientId: string;
  departmentId: string;
  dischargeReadyAt: string;
  status: DischargeStatus;
  completedAt: string | null;
  priorityScore: number;
  primaryBottleneck: CheckpointType | null;
  totalDelayMinutes: number;
}

export interface RecoveryScoreModel {
  id: string;
  dischargeCaseId: string;
  score: number;
  tier: Tier;
  factors: string; // JSON string
  estimatedRecoveryMinutes: number;
}

export interface AlertModel {
  id: string;
  severity: Severity;
  category: string;
  title: string;
  message: string;
  dischargeCaseId: string | null;
  acknowledged: boolean;
  createdAt: string;
}

export interface CapacityPredictionModel {
  id: string;
  hourOffset: number;
  availableBeds: number;
  recoverableBeds: number;
  predictedAvailableBeds: number;
  predictedRecoverableBeds: number;
}

// ===== Computed analytics =====
export interface ScoreFactor {
  label: string;
  points: number;
}

export interface RecoveryScoreResult {
  score: number;
  tier: Tier;
  factors: ScoreFactor[];
  estimatedRecoveryMinutes: number;
}

export interface CapacityMetrics {
  availableBeds: number;
  recoverableBeds: number;
  occupiedBeds: number;
  cleaningBeds: number;
  totalBeds: number;
  delayedDischarges: number;
  averageDelayHours: number;
  bedRecoveryScore: number;
  capacityRisk: CapacityRisk;
}

export interface BottleneckDistributionEntry {
  type: CheckpointType;
  label: string;
  delays: number;
  pending: number;
  delayed: number;
  avgDelayHours: number;
  totalDelayHours: number;
  bedsBlocked: number;
  severity: number;
}

export interface DepartmentPressure {
  id: string;
  code: string;
  name: string;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  recoverableBeds: number;
  bedDemand: number;
  recoveryPressure: number;
}

export interface ForecastPoint {
  hourOffset: number;
  availableBeds: number;
  recoverableBeds: number;
  predictedAvailableBeds: number;
  predictedRecoverableBeds: number;
}

export interface SimulationInputs {
  insuranceStaff: number;
  pharmacyStaff: number;
  additionalTransport: number;
  billingStaff: number;
  expectedDischarges: number;
  emergencyDemand: number;
}

export interface SimulationState {
  availableBeds: number;
  recoverableBeds: number;
  averageDelayHours: number;
  bedRecoveryScore: number;
  capacityRisk: CapacityRisk;
}

export interface SimulationResult {
  before: SimulationState;
  after: SimulationState;
  improvementPct: number;
  breakdown: {
    insuranceReductionPct: number;
    billingReductionPct: number;
    pharmacyReductionPct: number;
    transportReductionPct: number;
    netRecoveredBeds: number;
  };
}

export interface AIAnalysisResult {
  rootCause: string;
  operationalImpact: string;
  priority: Tier;
  recommendedAction: string;
  expectedBenefit: string;
  source: 'ai' | 'fallback';
}

export interface AIRecommendation {
  priority: number;
  title: string;
  body: string;
  expectedImpact: string;
  source: 'ai' | 'fallback';
}

// ===== API responses =====
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// ===== UI enrichment types =====
export interface DischargeCaseDetail {
  dischargeCase: DischargeCaseModel & {
    patient: PatientModel & { department: DepartmentModel; bed: BedModel | null };
    department: DepartmentModel;
    checkpoints: CheckpointModel[];
    timeline: TimelineEventModel[];
    recoveryScore: RecoveryScoreModel | null;
  };
}

export interface DischargeListItem {
  id: string;
  patientId: string;
  patientCode: string;
  patientName: string;
  age: number;
  gender: string;
  bedNumber: string | null;
  bedType: BedType | null;
  departmentCode: string;
  departmentName: string;
  dischargeReadyAt: string;
  status: DischargeStatus;
  primaryBottleneck: CheckpointType | null;
  totalDelayMinutes: number;
  priorityScore: number;
  score: number;
  tier: Tier;
  estimatedRecoveryMinutes: number;
  capacityImpact: number;
}

export const CHECKPOINT_LABELS: Record<CheckpointType, string> = {
  LAB: 'Lab Results',
  PHARMACY: 'Pharmacy',
  INSURANCE: 'Insurance Approval',
  TRANSPORT: 'Transport',
  DOCTOR: 'Doctor Sign-off',
  FAMILY: 'Family Counselling',
  BILLING: 'Billing',
};

export const CHECKPOINT_ORDER: CheckpointType[] = [
  'LAB',
  'PHARMACY',
  'INSURANCE',
  'TRANSPORT',
  'DOCTOR',
  'FAMILY',
  'BILLING',
];

export const TIER_COLORS: Record<Tier, { text: string; bg: string; border: string; dot: string }> = {
  CRITICAL: { text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', dot: 'bg-red-600' },
  HIGH: { text: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200', dot: 'bg-orange-500' },
  MEDIUM: { text: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-500' },
  LOW: { text: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-200', dot: 'bg-slate-500' },
};

export const SEVERITY_COLORS: Record<Severity, { text: string; bg: string; border: string; dot: string }> = {
  CRITICAL: { text: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', dot: 'bg-red-600' },
  HIGH: { text: 'text-orange-700', bg: 'bg-orange-50', border: 'border-orange-200', dot: 'bg-orange-500' },
  WARNING: { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-400' },
  INFO: { text: 'text-teal-700', bg: 'bg-teal-50', border: 'border-teal-200', dot: 'bg-teal-500' },
};
