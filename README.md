# CareBridge AI — Hospital Capacity Recovery Intelligence

> **Don't build more beds. Recover the beds you already have.**

CareBridge AI is an AI-powered hospital discharge and capacity recovery platform. It identifies hidden capacity trapped in discharge workflows by analyzing **7 discharge checkpoints**, finds the **root cause** of delays, prioritizes the **beds that can be recovered fastest**, predicts the **capacity impact**, and lets hospital managers **simulate interventions** before taking action.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) + TypeScript 5 |
| Styling | Tailwind CSS 4 + shadcn/ui (New York) |
| Charts | Recharts |
| Icons | Lucide React |
| Animations | Framer Motion |
| Database | Prisma ORM (SQLite for dev; swap to Neon PostgreSQL in production) |
| AI | Z.ai via `z-ai-web-dev-sdk` (server-side only) |
| State | Zustand (client) + simple `useApi` hook (server) |
| Markdown | react-markdown (for AI responses) |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser (single page, internal view switching)                 │
│  src/app/page.tsx → LoginScreen / Dashboard shell               │
└───────────────┬─────────────────────────────────────────────────┘
                │ fetch (relative URLs only)
                ▼
┌─────────────────────────────────────────────────────────────────┐
│  Next.js Route Handlers (src/app/api/...)                       │
│  dashboard · kpis · discharges · checkpoints · bottlenecks      │
│  capacity · forecast · alerts · departments · simulate          │
│  ai/analyze · ai/recommend · ai/query                            │
└───────────────┬─────────────────────────────────────────────────┘
                │
        ┌───────┴────────┐
        ▼                ▼
┌──────────────┐  ┌──────────────────────────────────────────────┐
│ Prisma + DB  │  │ Calculation library (pure TypeScript)        │
│ (SQLite)     │  │ recovery-score · capacity · bottlenecks      │
│              │  │ forecasting · simulation · departments      │
└──────────────┘  └──────────────┬───────────────────────────────┘
                                 │ structured facts JSON
                                 ▼
                        ┌────────────────────┐
                        │ Z.ai (server-only) │
                        │ root cause         │
                        │ recommendations    │
                        │ NL Q&A             │
                        └────────────────────┘
```

**AI safety:** Z.ai only ever receives computed facts (KPIs, bottleneck counts, recovery scores). It never sees raw patient data, never invents statistics, never diagnoses. If Z.ai is unavailable, a deterministic heuristic fallback kicks in — the dashboard and recommendations still work.

---

## The 7 Discharge Checkpoints

Every discharge-ready patient is evaluated against:

1. **Lab Results** — panel requested → completed → reviewed
2. **Pharmacy** — prescription verified, medications handed over
3. **Insurance Approval** — authorization request submitted → approved
4. **Transport** — non-emergency transport requested → assigned → pickup
5. **Doctor Sign-off** — attending physician final review → approval
6. **Family Counselling** — required session scheduled → completed
7. **Billing** — bill generated → insurance billing → clearance

Each checkpoint is `COMPLETED`, `PENDING`, or `DELAYED`. A bed is **RECOVERABLE** if the patient is discharge-ready AND at least one checkpoint is unresolved.

---

## Bed Recovery Score (0–100)

A transparent, explainable score per discharge case:

| Factor | Max points | Why |
|--------|-----------:|-----|
| Delay duration (capped, weighted by severity) | 25 | Longer delays = higher recoverability |
| Number of unresolved checkpoints | 15 | More friction = harder recovery |
| Bed type priority (ICU > PRIVATE > WARD > GENERAL) | 20 | ICU recovery is most valuable |
| Department bed demand | 15 | High-demand beds matter more |
| Estimated resolution time (quick wins bonus) | 15 | Fast wins should be prioritized |
| Bottleneck severity | 10 | Severe bottlenecks need urgent attention |

Tier: `≥85 CRITICAL · 70–84 HIGH · 50–69 MEDIUM · <50 LOW`

Score breakdown is shown in the patient drawer (expandable accordion).

---

## Capacity Forecasting

Deterministic forecast over 2h / 6h / 12h / 24h windows:
- Predicted available beds = current available + (historical discharge rate × hours) − expected admissions
- Predicted recoverable beds = current recoverable − (resolution rate × hours)
- Critical threshold = 5 available beds (red dashed line on chart)

Not AI-generated — pure arithmetic from real DB data.

---

## What-If Simulator

Adjust 6 operational levers and instantly see before/after metrics:

- **Insurance Staff** (reviewers)
- **Pharmacy Staff** (discharge pharmacists)
- **Additional Transport** (non-emergency units)
- **Billing Staff** (reconciliation specialists)
- **Expected Discharges** (slider)
- **Emergency Demand** (slider)

Plus 6 preset scenarios: Insurance Bottleneck, Pharmacy Surge, Transport Shortage, Billing Backlog, Mass Discharge, Emergency Surge.

Each additional staff reduces the corresponding bottleneck's delay by ~25–35%. The simulator computes new available beds, recoverable beds, average delay, recovery score, and capacity risk. Shows the capacity improvement % and beds recovered.

---

## Getting Started

```bash
# 1. Install dependencies
bun install

# 2. Set up the database
cp .env.example .env
bun run db:push        # create schema

# 3. Seed realistic demo data
bun run scripts/seed.ts

# 4. Start dev server
bun run dev
# → open http://localhost:3000
```

Sign in with any email/password (the login screen is for demo polish — no real auth).

---

## Project Structure

```
prisma/
  schema.prisma              # 13 models: Department, Bed, Patient, DischargeCase,
                             # Checkpoint, TimelineEvent, RecoveryScore,
                             # CapacityPrediction, SimulationRun,
                             # AIRecommendation, Alert, ...
scripts/
  seed.ts                    # Deterministic seed (mulberry32 PRNG)
src/
  app/
    page.tsx                 # Single-page entry (login → dashboard shell)
    api/                     # 14 route handlers
  components/
    layout/                  # Sidebar, Header, LoginScreen
    dashboard/               # OverviewView, KPI grid, Hidden Capacity hero,
                             # Bottleneck chart card, AI Root-Cause card
    patients/                # Patient table, Discharge queue view,
                             # Patient detail drawer
    capacity/                # Capacity Intelligence view (forecast + analytics)
    simulator/               # What-If simulator view
    ai/                      # AI Insights view (root cause, action plan, chat)
    alerts/                  # Alert center
    charts/                  # RecoveryGauge, BottleneckChart, Sparkline,
                             # CapacityForecastChart, SimulationChart,
                             # BedCapacityBar, DepartmentPressureChart
    kpi/                     # KPI card + grid
    ui/                      # shadcn/ui primitives
  hooks/
    use-count-up.ts          # useCountUp, useDebounced, useApi
  lib/
    db.ts                    # Prisma client
    api-utils.ts             # ok/err response helpers
    ai/
      prompts.ts             # CareBridge system prompt
      zai.ts                 # Z.ai client wrapper
    calculations/
      recovery-score.ts      # Score formula + DB persistence
      capacity.ts            # Bed walk + KPI computation
      bottlenecks.ts         # 7-checkpoint distribution
      forecasting.ts         # Deterministic 2/6/12/24h forecast
      simulation.ts           # What-if simulator math
      departments.ts          # Department recovery pressure
      index.ts                # Barrel
  stores/
    ui-store.ts               # Zustand: currentView, selectedPatientId, drawer
  types/
    index.ts                 # All shared TypeScript types
```

---

## Hackathon Pitch

> **CareBridge AI is an intelligent hospital capacity recovery platform that identifies hidden capacity trapped in discharge workflows. Instead of simply showing bed availability, it analyzes seven discharge checkpoints, finds the root cause of delays, prioritizes the beds that can be recovered fastest, predicts the capacity impact, and lets hospital managers simulate interventions before taking action.**

### Demo flow (2–3 minutes)

1. Land on login → sign in → **Overview** dashboard (70 available, 22 recoverable, HIGH risk).
2. AI Root-Cause card shows **Insurance Approval** is the primary bottleneck (8 cases, 3.6h avg delay, 92/100 severity).
3. Open **What-If Simulator** → click **Insurance Bottleneck** preset (+2 staff).
4. Watch recoverable beds climb, average delay drop, capacity risk fall.
5. Open **AI Insights** → ask "Which checkpoint is causing the most delay?" → Z.ai responds with structured evidence.
6. Review the **AI Action Plan** (3 Z.ai-generated priorities with expected impact).
7. Open a patient drawer → see 7 checkpoints, recovery score gauge, score breakdown, recovery timeline, and AI recommended action.

---

## Production Notes

- **Switch to Neon PostgreSQL**: edit `prisma/schema.prisma` → `provider = "postgresql"`, set `DATABASE_URL` to the Neon connection string, run `bun run db:push`.
- **Z.ai API key**: in dev, the SDK reads `/etc/.z-ai-config`. In production, set `ZAI_API_KEY` and `ZAI_BASE_URL` env vars.
- **Auth**: the login screen is decorative. Wire up NextAuth.js (already installed) for real authentication.
- **Realtime**: for live bed status updates, add a Socket.io mini-service per the skill docs.
