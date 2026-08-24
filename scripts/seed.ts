/**
 * CareBridge AI — Deterministic seed script.
 *
 * Run: `bun run scripts/seed.ts`
 *
 * Creates:
 *  - 5 departments (Cardiology, Emergency, General Medicine, Neurology, Orthopedics)
 *  - 100 beds (B-101 .. B-200) with proper bed types & statuses
 *  - 33 patients (25 discharge-ready + 8 not-yet-ready)
 *  - 25 DischargeCases × 7 Checkpoints each, covering every bottleneck pattern
 *  - Timeline events for each case
 *  - Alert records
 *  - Bottleneck distribution targets (insurance=8, billing=6, pharmacy=5, lab=4, transport=3, doctor=2, family=2)
 *
 * Deterministic: uses a seeded mulberry32 PRNG so re-runs produce identical data.
 * After seeding, recompute derived analytics (recovery scores, capacity predictions).
 */

import { db } from '../src/lib/db';
import { recomputeAllRecoveryScores, computeForecast } from '../src/lib/calculations';
import type { CheckpointType, BedType } from '../src/types';

// ===== Deterministic PRNG (mulberry32) =====
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20260824);
function randInt(min: number, max: number) {
  return Math.floor(rng() * (max - min + 1)) + min;
}
function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

// ===== Fixed reference time (deterministic) =====
// Use a fixed base so the seed is reproducible. We anchor to "today at 09:00 UTC"
// computed via Date but reduced to day boundary so re-runs within the same day match.
const NOW = new Date();
NOW.setUTCHours(9, 0, 0, 0);
const HOUR = 60 * 60 * 1000;
function hoursAgo(h: number) {
  return new Date(NOW.getTime() - h * HOUR);
}
function hoursAhead(h: number) {
  return new Date(NOW.getTime() + h * HOUR);
}

// ===== Department definitions =====
const DEPARTMENTS = [
  { code: 'CARD', name: 'Cardiology', bedDemand: 78, totalBeds: 20, bedTypes: ['ICU', 'ICU', 'ICU', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'WARD', 'WARD', 'WARD', 'WARD', 'PRIVATE', 'GENERAL', 'WARD'] },
  { code: 'EMER', name: 'Emergency', bedDemand: 92, totalBeds: 24, bedTypes: ['ICU', 'ICU', 'ICU', 'ICU', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'WARD', 'WARD', 'WARD', 'WARD', 'WARD', 'GENERAL'] },
  { code: 'GMED', name: 'General Medicine', bedDemand: 65, totalBeds: 22, bedTypes: ['ICU', 'ICU', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'WARD', 'WARD', 'WARD', 'WARD', 'GENERAL'] },
  { code: 'NEUR', name: 'Neurology', bedDemand: 58, totalBeds: 18, bedTypes: ['ICU', 'ICU', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'WARD', 'WARD', 'WARD', 'WARD'] },
  { code: 'ORTH', name: 'Orthopedics', bedDemand: 50, totalBeds: 16, bedTypes: ['ICU', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'PRIVATE', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'GENERAL', 'WARD', 'WARD', 'WARD'] },
];

// Total: 20+24+22+18+16 = 100 beds

const CHECKPOINT_TYPES: CheckpointType[] = ['LAB', 'PHARMACY', 'INSURANCE', 'TRANSPORT', 'DOCTOR', 'FAMILY', 'BILLING'];

// ===== Bottleneck scenarios (per discharge-ready patient) =====
// Each scenario lists which checkpoints are DELAYED. Everything else is COMPLETED (normal).
// Targets: ins=8, bil=6, phar=5, lab=4, trans=3, doc=2, fam=2
type Scenario = { id: string; dept: string; delays: CheckpointType[]; bedType?: BedType };

const SCENARIOS: Scenario[] = [
  // Normal discharges (no delays) — these get dischargeCase.status=COMPLETED, bed=AVAILABLE
  { id: 'N1', dept: 'CARD', delays: [] },
  { id: 'N2', dept: 'GMED', delays: [] },
  { id: 'N3', dept: 'ORTH', delays: [] },

  // Insurance only (4) → insurance=4
  { id: 'I1', dept: 'CARD', delays: ['INSURANCE'], bedType: 'ICU' },
  { id: 'I2', dept: 'EMER', delays: ['INSURANCE'], bedType: 'GENERAL' },
  { id: 'I3', dept: 'GMED', delays: ['INSURANCE'], bedType: 'PRIVATE' },
  { id: 'I4', dept: 'NEUR', delays: ['INSURANCE'], bedType: 'GENERAL' },

  // Billing only (2) → billing=2
  { id: 'B1', dept: 'CARD', delays: ['BILLING'] },
  { id: 'B2', dept: 'GMED', delays: ['BILLING'] },

  // Pharmacy only (2) → pharmacy=2
  { id: 'P1', dept: 'EMER', delays: ['PHARMACY'], bedType: 'GENERAL' },
  { id: 'P2', dept: 'ORTH', delays: ['PHARMACY'] },

  // Transport only (2) → transport=2
  { id: 'T1', dept: 'GMED', delays: ['TRANSPORT'] },
  { id: 'T2', dept: 'NEUR', delays: ['TRANSPORT'] },

  // Lab only (2) → lab=2
  { id: 'L1', dept: 'CARD', delays: ['LAB'], bedType: 'ICU' },
  { id: 'L2', dept: 'EMER', delays: ['LAB'], bedType: 'GENERAL' },

  // Doctor only (1) → doctor=1
  { id: 'D1', dept: 'NEUR', delays: ['DOCTOR'] },

  // Family only (1) → family=1
  { id: 'F1', dept: 'ORTH', delays: ['FAMILY'] },

  // Insurance + Billing (3) → insurance+3, billing+3
  { id: 'IB1', dept: 'CARD', delays: ['INSURANCE', 'BILLING'], bedType: 'PRIVATE' },
  { id: 'IB2', dept: 'EMER', delays: ['INSURANCE', 'BILLING'], bedType: 'GENERAL' },
  { id: 'IB3', dept: 'GMED', delays: ['INSURANCE', 'BILLING'] },

  // Insurance + Pharmacy (1) → insurance+1, pharmacy+1
  { id: 'IP1', dept: 'NEUR', delays: ['INSURANCE', 'PHARMACY'] },

  // Lab + Pharmacy (2) → lab+2, pharmacy+2
  { id: 'LP1', dept: 'CARD', delays: ['LAB', 'PHARMACY'], bedType: 'ICU' },
  { id: 'LP2', dept: 'GMED', delays: ['LAB', 'PHARMACY'] },

  // Transport + Doctor (1) → transport+1, doctor+1
  { id: 'TD1', dept: 'ORTH', delays: ['TRANSPORT', 'DOCTOR'] },

  // Billing + Family (1) → billing+1, family+1
  { id: 'BF1', dept: 'EMER', delays: ['BILLING', 'FAMILY'], bedType: 'GENERAL' },
];

// 3 + 4+2+2+2+2+1+1 + 3+1+2+1+1 = 3+14+8 = 25 scenarios ✓

// Verify bottleneck totals:
// insurance: I1-I4 (4) + IB1-IB3 (3) + IP1 (1) = 8 ✓
// billing: B1-B2 (2) + IB1-IB3 (3) + BF1 (1) = 6 ✓
// pharmacy: P1-P2 (2) + IP1 (1) + LP1-LP2 (2) = 5 ✓
// lab: L1-L2 (2) + LP1-LP2 (2) = 4 ✓
// transport: T1-T2 (2) + TD1 (1) = 3 ✓
// doctor: D1 (1) + TD1 (1) = 2 ✓
// family: F1 (1) + BF1 (1) = 2 ✓

// ===== Names =====
const FIRST_NAMES = ['James', 'Maria', 'Robert', 'Linda', 'Michael', 'Patricia', 'John', 'Jennifer', 'David', 'Elizabeth', 'William', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen', 'Christopher', 'Nancy', 'Daniel', 'Lisa', 'Matthew', 'Margaret', 'Anthony', 'Sandra', 'Mark', 'Ashley', 'Donald', 'Kimberly', 'Steven', 'Emily', 'Paul', 'Donna'];
const LAST_NAMES = ['Anderson', 'Bennett', 'Carter', 'Daniels', 'Edwards', 'Foster', 'Graham', 'Harris', 'Ingram', 'Jenkins', 'Klein', 'Lawson', 'Mitchell', 'Nelson', 'Owens', 'Patel', 'Quinn', 'Reynolds', 'Sullivan', 'Thompson', 'Underwood', 'Vasquez', 'Walker', 'Xu', 'Young', 'Zimmerman'];

function makeName(i: number) {
  // Deterministic from index
  const r1 = mulberry32(1000 + i)();
  const r2 = mulberry32(2000 + i)();
  const first = FIRST_NAMES[Math.floor(r1 * FIRST_NAMES.length)];
  const last = LAST_NAMES[Math.floor(r2 * LAST_NAMES.length)];
  return `${first} ${last}`;
}

// ===== Severity weights per bottleneck type =====
const SEVERITY_WEIGHTS: Record<CheckpointType, number> = {
  INSURANCE: 92,
  BILLING: 70,
  PHARMACY: 65,
  LAB: 55,
  TRANSPORT: 50,
  DOCTOR: 45,
  FAMILY: 35,
};

const CHECKPOINT_LABELS_FOR_META: Record<CheckpointType, string> = {
  LAB: 'pending lab results panel',
  PHARMACY: 'discharge medications pending verification',
  INSURANCE: 'authorization pending with payer',
  TRANSPORT: 'awaiting non-emergency transport',
  DOCTOR: 'attending sign-off pending',
  FAMILY: 'family counselling scheduled',
  BILLING: 'final bill reconciliation pending',
};

async function main() {
  console.log('🧹 Cleaning existing data...');
  await Promise.all([
    db.alert.deleteMany(),
    db.timelineEvent.deleteMany(),
    db.recoveryScore.deleteMany(),
    db.simulationRun.deleteMany(),
    db.aIRecommendation.deleteMany(),
    db.capacityPrediction.deleteMany(),
  ]);
  await db.checkpoint.deleteMany();
  await db.dischargeCase.deleteMany();
  await db.patient.deleteMany();
  await db.bed.deleteMany();
  await db.department.deleteMany();
  console.log('   ✓ Cleaned');

  // ===== Departments =====
  console.log('🏥 Creating departments...');
  const deptMap = new Map<string, string>();
  for (const d of DEPARTMENTS) {
    const dept = await db.department.create({
      data: { code: d.code, name: d.name, bedDemand: d.bedDemand, totalBeds: d.totalBeds },
    });
    deptMap.set(d.code, dept.id);
  }

  // ===== Beds =====
  console.log('🛏️  Creating 100 beds...');
  let bedCounter = 101;
  const bedsByDept: Record<string, { id: string; bedNumber: string; bedType: BedType }[]> = {};
  for (const d of DEPARTMENTS) {
    bedsByDept[d.code] = [];
    for (let i = 0; i < d.bedTypes.length; i++) {
      const bedNumber = `B-${bedCounter++}`;
      const bedType = d.bedTypes[i] as BedType;
      const bed = await db.bed.create({
        data: {
          bedNumber,
          bedType,
          departmentId: deptMap.get(d.code)!,
          status: 'AVAILABLE',
        },
      });
      bedsByDept[d.code].push({ id: bed.id, bedNumber, bedType });
    }
  }

  // ===== Patients + Discharge Cases =====
  console.log('👤 Creating patients + discharge cases...');
  let patientCounter = 1001;
  const bedUsageIndex: Record<string, number> = {};
  DEPARTMENTS.forEach((d) => (bedUsageIndex[d.code] = 0));

  function takeBed(deptCode: string, preferredType?: BedType) {
    const beds = bedsByDept[deptCode];
    // try preferred type first
    if (preferredType) {
      const idx = beds.findIndex((b) => b.bedType === preferredType && bedUsageIndex[deptCode] <= beds.indexOf(b));
      if (idx !== -1 && idx >= bedUsageIndex[deptCode]) {
        bedUsageIndex[deptCode] = idx + 1;
        return beds[idx];
      }
    }
    const bed = beds[bedUsageIndex[deptCode]++];
    return bed;
  }

  // First: create the 25 discharge-ready patients with scenarios
  const createdCases: { caseId: string; patientCode: string; deptCode: string; bedNumber: string; bedType: BedType; primaryBottleneck: CheckpointType | null; totalDelayMinutes: number; severity: number }[] = [];

  for (let s = 0; s < SCENARIOS.length; s++) {
    const scenario = SCENARIOS[s];
    const deptId = deptMap.get(scenario.dept)!;
    const bed = takeBed(scenario.dept, scenario.bedType);
    const patientCode = `P-${patientCounter++}`;
    const name = makeName(s);
    const age = randInt(28, 89);
    const gender = rng() > 0.5 ? 'M' : 'F';

    // Admission: 3-12 days ago
    const admissionDays = randInt(3, 12);
    const admissionDate = hoursAgo(admissionDays * 24 + randInt(0, 8));
    // discharge ready 4-72 hours ago
    const readyHoursAgo = randInt(4, 72);
    const dischargeReadyAt = hoursAgo(readyHoursAgo);

    const isNormal = scenario.delays.length === 0;

    const patient = await db.patient.create({
      data: {
        patientCode,
        name,
        age,
        gender,
        departmentId: deptId,
        bedId: bed.id,
        admissionDate,
        dischargeReady: true,
        dischargeReadyAt,
      },
    });

    // Update bed status
    await db.bed.update({
      where: { id: bed.id },
      data: { status: isNormal ? 'AVAILABLE' : 'RECOVERABLE' },
    });

    // Create DischargeCase
    const dc = await db.dischargeCase.create({
      data: {
        patientId: patient.id,
        departmentId: deptId,
        dischargeReadyAt,
        status: isNormal ? 'COMPLETED' : 'PENDING',
        completedAt: isNormal ? hoursAgo(randInt(0, 3)) : null,
        priorityScore: 0,
        primaryBottleneck: null,
        totalDelayMinutes: 0,
      },
    });

    // ===== Create 7 Checkpoints =====
    let totalDelayMinutes = 0;
    let primaryBottleneck: CheckpointType | null = null;
    let maxSeverity = 0;

    for (const type of CHECKPOINT_TYPES) {
      const isDelayed = scenario.delays.includes(type);
      const requestedAt = new Date(dischargeReadyAt.getTime() + randInt(0, 60) * 60 * 1000);

      let status: 'COMPLETED' | 'PENDING' | 'DELAYED';
      let completedAt: Date | null = null;
      let delayMinutes = 0;
      let severity = 0;

      if (isNormal) {
        // Normal: everything COMPLETED
        status = 'COMPLETED';
        completedAt = new Date(requestedAt.getTime() + randInt(20, 90) * 60 * 1000);
      } else if (isDelayed) {
        status = 'DELAYED';
        delayMinutes = randInt(60, 360); // 1h-6h delay
        severity = SEVERITY_WEIGHTS[type];
        totalDelayMinutes += delayMinutes;
        if (severity > maxSeverity) {
          maxSeverity = severity;
          primaryBottleneck = type;
        }
      } else {
        // Non-delayed, non-normal: COMPLETED
        status = 'COMPLETED';
        completedAt = new Date(requestedAt.getTime() + randInt(15, 120) * 60 * 1000);
      }

      await db.checkpoint.create({
        data: {
          dischargeCaseId: dc.id,
          type,
          status,
          requestedAt,
          completedAt,
          delayMinutes,
          severity,
          metadata: JSON.stringify({ note: CHECKPOINT_LABELS_FOR_META[type], auto: true }),
        },
      });
    }

    // Update DischargeCase with computed fields
    const priorityScore = Math.min(100, totalDelayMinutes / 6 + maxSeverity / 2 + (scenario.bedType === 'ICU' ? 15 : scenario.bedType === 'PRIVATE' ? 10 : 5));
    await db.dischargeCase.update({
      where: { id: dc.id },
      data: {
        primaryBottleneck,
        totalDelayMinutes,
        priorityScore: Math.round(priorityScore),
      },
    });

    // ===== Timeline Events (5-10) =====
    const events = buildTimelineEvents(dischargeReadyAt, scenario.delays, isNormal);
    for (const ev of events) {
      await db.timelineEvent.create({
        data: {
          dischargeCaseId: dc.id,
          event: ev.event,
          timestamp: ev.timestamp,
          isDelay: ev.isDelay,
        },
      });
    }

    createdCases.push({
      caseId: dc.id,
      patientCode,
      deptCode: scenario.dept,
      bedNumber: bed.bedNumber,
      bedType: bed.bedType,
      primaryBottleneck,
      totalDelayMinutes,
      severity: maxSeverity,
    });
  }

  // ===== Create 8 non-discharge-ready patients (occupying beds) =====
  console.log('🏥 Creating 8 occupied patients (not discharge-ready)...');
  const occupiedDeptCycle = ['CARD', 'EMER', 'GMED', 'NEUR', 'ORTH', 'CARD', 'EMER', 'GMED'];
  for (let i = 0; i < 8; i++) {
    const deptCode = occupiedDeptCycle[i];
    const deptId = deptMap.get(deptCode)!;
    const bed = takeBed(deptCode);
    const patientCode = `P-${patientCounter++}`;
    const name = makeName(100 + i);
    const age = randInt(22, 92);
    const gender = rng() > 0.5 ? 'M' : 'F';
    const admissionDays = randInt(1, 5);
    const admissionDate = hoursAgo(admissionDays * 24 + randInt(2, 14));

    await db.patient.create({
      data: {
        patientCode,
        name,
        age,
        gender,
        departmentId: deptId,
        bedId: bed.id,
        admissionDate,
        dischargeReady: false,
        dischargeReadyAt: null,
      },
    });
    await db.bed.update({
      where: { id: bed.id },
      data: { status: 'OCCUPIED' },
    });
  }

  // ===== Alerts =====
  console.log('🚨 Creating alerts...');
  const insuranceCase = createdCases.find((c) => c.primaryBottleneck === 'INSURANCE');
  const billingCase = createdCases.find((c) => c.primaryBottleneck === 'BILLING');
  const transportCase = createdCases.find((c) => c.primaryBottleneck === 'TRANSPORT');
  const pharmacyCase = createdCases.find((c) => c.primaryBottleneck === 'PHARMACY');

  const alerts = [
    {
      severity: 'CRITICAL',
      category: 'INSURANCE',
      title: 'Insurance authorization backlog',
      message: `${createdCases.filter((c) => c.primaryBottleneck === 'INSURANCE').length} patients blocked by pending insurance approval. Estimated 4.2h average delay per case. ED boarding risk elevated.`,
      dischargeCaseId: insuranceCase?.caseId ?? null,
    },
    {
      severity: 'HIGH',
      category: 'BILLING',
      title: 'Billing queue increasing',
      message: 'Billing reconciliation delays up 23% vs. yesterday. 6 patients affected, 2 in ICU-tier beds.',
      dischargeCaseId: billingCase?.caseId ?? null,
    },
    {
      severity: 'WARNING',
      category: 'TRANSPORT',
      title: 'Transport availability constrained',
      message: 'Only 2 of 4 contracted non-emergency transport units on duty today. Expect 1-2h additional wait for discharge transport.',
      dischargeCaseId: transportCase?.caseId ?? null,
    },
    {
      severity: 'INFO',
      category: 'PHARMACY',
      title: 'Pharmacy discharge verification window',
      message: 'Discharge pharmacist on rounds. Estimated 45min verification window per case.',
      dischargeCaseId: pharmacyCase?.caseId ?? null,
    },
    {
      severity: 'HIGH',
      category: 'CAPACITY',
      title: 'Projected capacity shortfall in 6 hours',
      message: 'Forecast model predicts available beds will drop below 8 within 6 hours if current discharge bottlenecks persist.',
      dischargeCaseId: null,
    },
    {
      severity: 'WARNING',
      category: 'INSURANCE',
      title: 'Payer response time degraded',
      message: 'Primary commercial payer response time increased from 1.8h to 3.1h over the past 7 days.',
      dischargeCaseId: null,
    },
  ];

  for (const a of alerts) {
    await db.alert.create({
      data: {
        severity: a.severity,
        category: a.category,
        title: a.title,
        message: a.message,
        dischargeCaseId: a.dischargeCaseId,
        acknowledged: false,
        createdAt: hoursAgo(randInt(1, 18)),
      },
    });
  }

  console.log(`✅ Seeded ${createdCases.length} discharge cases, ${patientCounter - 1001} patients total, 100 beds, ${alerts.length} alerts`);
  console.log('📊 Bottleneck distribution:');
  for (const t of CHECKPOINT_TYPES) {
    const count = createdCases.filter((c) => c.primaryBottleneck === t).length;
    console.log(`   ${t}: ${count} primary bottleneck cases`);
  }

  console.log('\n📈 Recomputing recovery scores...');
  const n = await recomputeAllRecoveryScores();
  console.log(`   ✓ Recomputed ${n} recovery scores`);

  console.log('🔮 Computing capacity forecast...');
  const points = await computeForecast();
  for (const p of points) {
    console.log(`   h+${p.hourOffset}: available ${p.availableBeds} → ${p.predictedAvailableBeds}, recoverable ${p.recoverableBeds} → ${p.predictedRecoverableBeds}`);
  }

  console.log('\n✨ Seed complete. Start dev server: bun run dev');
  await db.$disconnect();
}

// ===== Timeline event builder =====
function buildTimelineEvents(dischargeReadyAt: Date, delays: CheckpointType[], isNormal: boolean) {
  const events: { event: string; timestamp: Date; isDelay: boolean }[] = [];
  const baseTime = new Date(dischargeReadyAt);

  // Always start with discharge-ready event
  events.push({
    event: 'Patient marked discharge-ready by attending physician',
    timestamp: baseTime,
    isDelay: false,
  });

  // Lab checkpoint
  if (delays.includes('LAB')) {
    events.push({ event: 'Lab results requested — pending panel', timestamp: new Date(baseTime.getTime() + 30 * 60 * 1000), isDelay: true });
    events.push({ event: 'Lab results still pending — 90 min delay flagged', timestamp: new Date(baseTime.getTime() + 2 * HOUR), isDelay: true });
  } else {
    events.push({ event: 'Lab results received and reviewed', timestamp: new Date(baseTime.getTime() + 45 * 60 * 1000), isDelay: false });
  }

  // Pharmacy
  if (delays.includes('PHARMACY')) {
    events.push({ event: 'Discharge medications sent to pharmacy — verification pending', timestamp: new Date(baseTime.getTime() + 1 * HOUR), isDelay: true });
  } else {
    events.push({ event: 'Pharmacy verified discharge medications', timestamp: new Date(baseTime.getTime() + 90 * 60 * 1000), isDelay: false });
  }

  // Insurance
  if (delays.includes('INSURANCE')) {
    events.push({ event: 'Insurance authorization request submitted to payer', timestamp: new Date(baseTime.getTime() + 1.5 * HOUR), isDelay: false });
    events.push({ event: 'Payer response pending — 2h+ delay exceeds SLA', timestamp: new Date(baseTime.getTime() + 3.5 * HOUR), isDelay: true });
  } else {
    events.push({ event: 'Insurance authorization confirmed', timestamp: new Date(baseTime.getTime() + 2 * HOUR), isDelay: false });
  }

  // Transport
  if (delays.includes('TRANSPORT')) {
    events.push({ event: 'Transport requested — no units available', timestamp: new Date(baseTime.getTime() + 2 * HOUR), isDelay: true });
  } else {
    events.push({ event: 'Discharge transport scheduled', timestamp: new Date(baseTime.getTime() + 2.5 * HOUR), isDelay: false });
  }

  // Doctor sign-off
  if (delays.includes('DOCTOR')) {
    events.push({ event: 'Awaiting attending physician final sign-off', timestamp: new Date(baseTime.getTime() + 1 * HOUR), isDelay: true });
  } else {
    events.push({ event: 'Attending physician signed discharge order', timestamp: new Date(baseTime.getTime() + 75 * 60 * 1000), isDelay: false });
  }

  // Family counselling
  if (delays.includes('FAMILY')) {
    events.push({ event: 'Family counselling session pending — next-of-kin unreachable', timestamp: new Date(baseTime.getTime() + 2 * HOUR), isDelay: true });
  } else {
    events.push({ event: 'Family counselling completed', timestamp: new Date(baseTime.getTime() + 2 * HOUR), isDelay: false });
  }

  // Billing
  if (delays.includes('BILLING')) {
    events.push({ event: 'Final bill reconciliation in progress — payer dispute pending', timestamp: new Date(baseTime.getTime() + 2.5 * HOUR), isDelay: true });
  } else {
    events.push({ event: 'Billing reconciliation completed', timestamp: new Date(baseTime.getTime() + 3 * HOUR), isDelay: false });
  }

  // Final
  if (isNormal) {
    events.push({ event: 'Patient discharged — bed released to cleaning', timestamp: new Date(baseTime.getTime() + 3.5 * HOUR), isDelay: false });
  } else {
    events.push({ event: `Discharge blocked — awaiting ${delays.join(', ')} resolution`, timestamp: new Date(baseTime.getTime() + 4 * HOUR), isDelay: true });
  }

  return events;
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
