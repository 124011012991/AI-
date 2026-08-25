// CareBridge AI — Z.ai SDK wrapper with deterministic fallback.
// All server-side. Never import this from a client component.

import ZAI from 'z-ai-web-dev-sdk';
import { CAREBRIDGE_SYSTEM_PROMPT } from './prompts';
import type { AIAnalysisResult, AIRecommendation, BottleneckDistributionEntry, CapacityMetrics } from '@/types';

let zaiPromise: Promise<unknown> | null = null;

async function getClient() {
  if (!zaiPromise) {
    zaiPromise = ZAI.create();
  }
  return (await zaiPromise) as Awaited<ReturnType<typeof ZAI.create>>;
}

interface StructuredFacts {
  hospital: string;
  capacity: CapacityMetrics;
  bottlenecks: BottleneckDistributionEntry[];
  topDelayedCases: Array<{
    patientCode: string;
    department: string;
    bottleneck: string | null;
    delayMinutes: number;
    bedType: string;
  }>;
}

/**
 * Try Z.ai, fall back to deterministic, fact-derived analysis if Z.ai is unavailable.
 */
export async function runAIAnalysis(facts: StructuredFacts): Promise<AIAnalysisResult> {
  const primaryBottleneck = facts.bottlenecks[0];
  const fallback = buildFallbackAnalysis(facts, primaryBottleneck);

  try {
    const client = await getClient();
    const completion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: CAREBRIDGE_SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Analyze the following hospital discharge operations facts. Return your analysis in this exact markdown structure:

**Root Cause**: <one paragraph>
**Operational Impact**: <one paragraph>
**Priority**: <CRITICAL | HIGH | MEDIUM | LOW>
**Recommended Action**: <one paragraph>
**Expected Benefit**: <one paragraph>

Facts:
${JSON.stringify(facts, null, 2)}`,
        },
      ],
      thinking: { type: 'disabled' },
    });

    const text = completion.choices[0]?.message?.content ?? '';
    if (!text || text.length < 30) return { ...fallback, source: 'fallback' };

    return {
      rootCause: extractSection(text, 'Root Cause') || fallback.rootCause,
      operationalImpact: extractSection(text, 'Operational Impact') || fallback.operationalImpact,
      priority: (extractSection(text, 'Priority') as AIAnalysisResult['priority']) || fallback.priority,
      recommendedAction: extractSection(text, 'Recommended Action') || fallback.recommendedAction,
      expectedBenefit: extractSection(text, 'Expected Benefit') || fallback.expectedBenefit,
      source: 'ai',
    };
  } catch (err) {
    console.error('[ZAI analyze] fallback used:', err instanceof Error ? err.message : String(err));
    return { ...fallback, source: 'fallback' };
  }
}

/**
 * Ask Z.ai a free-form question about hospital operations.
 * Falls back to a deterministic, fact-derived answer.
 */
export async function runAIQuery(
  question: string,
  facts: StructuredFacts
): Promise<{ answer: string; source: 'ai' | 'fallback' }> {
  const fallback = buildFallbackAnswer(question, facts);
  try {
    const client = await getClient();
    const completion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: CAREBRIDGE_SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Question from a hospital administrator: "${question}"

Answer the question using ONLY these facts (do not invent numbers or patients). Be concise (max 150 words), use markdown bullet points where helpful.

Facts:
${JSON.stringify(facts, null, 2)}`,
        },
      ],
      thinking: { type: 'disabled' },
    });
    const text = completion.choices[0]?.message?.content ?? '';
    if (!text || text.length < 20) return { answer: fallback, source: 'fallback' };
    return { answer: text, source: 'ai' };
  } catch (err) {
    console.error('[ZAI query] fallback used:', err instanceof Error ? err.message : String(err));
    return { answer: fallback, source: 'fallback' };
  }
}

/**
 * Ask Z.ai for 3 prioritized recommendations. Falls back to deterministic ranking.
 */
export async function runAIRecommendations(
  facts: StructuredFacts
): Promise<AIRecommendation[]> {
  const fallback = buildFallbackRecommendations(facts);
  try {
    const client = await getClient();
    const completion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: CAREBRIDGE_SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Based on the hospital operations facts below, return exactly 3 prioritized operational recommendations.
Format each as:
**Priority N: <Title>**
<one-sentence body>
**Expected Impact**: <short measurable impact>

Facts:
${JSON.stringify(facts, null, 2)}`,
        },
      ],
      thinking: { type: 'disabled' },
    });
    const text = completion.choices[0]?.message?.content ?? '';
    const parsed = parseRecommendations(text);
    if (parsed.length === 0) return fallback;
    return parsed;
  } catch (err) {
    console.error('[ZAI recommend] fallback used:', err instanceof Error ? err.message : String(err));
    return fallback;
  }
}

// ===== Helpers =====

function extractSection(text: string, sectionName: string): string | null {
  // Match **Section Name**: <content> up to next **Section** or end
  const re = new RegExp(`\\*\\*${escapeRegExp(sectionName)}\\*\\*\\s*:?\\s*([\\s\\S]*?)(?=\\n\\s*\\*\\*|$)`, 'i');
  const m = text.match(re);
  if (!m) return null;
  return m[1].trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseRecommendations(text: string): AIRecommendation[] {
  const recs: AIRecommendation[] = [];
  const blocks = text.split(/\*\*Priority\s+\d+/i).slice(1);
  for (let i = 0; i < blocks.length && recs.length < 3; i++) {
    const block = blocks[i];
    const titleMatch = block.match(/^:\s*([^\n*]+)/i);
    const title = titleMatch ? titleMatch[1].trim().replace(/[\s*:]+$/, '') : `Recommendation ${i + 1}`;
    const impactMatch = block.match(/\*\*Expected Impact\*\*\s*:?\s*([^\n]+)/i);
    const expectedImpact = impactMatch ? impactMatch[1].trim() : 'Improved capacity throughput';
    const bodyMatch = block.match(/^[^:\n]*:?\n([\s\S]*?)(?=\*\*Expected Impact|$)/i);
    const body = bodyMatch ? bodyMatch[1].trim() : block.trim().split('\n').slice(0, 2).join(' ');
    if (title && body) {
      recs.push({ priority: i + 1, title, body, expectedImpact, source: 'ai' });
    }
  }
  return recs;
}

function buildFallbackAnalysis(
  facts: StructuredFacts,
  primary: BottleneckDistributionEntry | undefined
): AIAnalysisResult {
  if (!primary) {
    return {
      rootCause: 'No active bottleneck detected. Discharge workflow is operating within normal parameters.',
      operationalImpact: 'All checkpoints are progressing. Maintain current staffing levels and monitoring cadence.',
      priority: 'LOW',
      recommendedAction: 'Continue routine discharge coordination. Review tomorrow\u2019s forecast to anticipate demand.',
      expectedBenefit: 'Sustained capacity stability with no immediate recovery actions required.',
      source: 'fallback',
    };
  }
  const bottleneckLabel = primary.label.toLowerCase();
  const bedsBlocked = primary.bedsBlocked;
  const avgHours = primary.avgDelayHours.toFixed(1);
  const risk = facts.capacity.capacityRisk;

  return {
    rootCause: `${primary.label} is the dominant discharge bottleneck, blocking ${bedsBlocked} recoverable beds with an average delay of ${avgHours} hours per case. Most affected patients sit in high-acuity departments where bed turnover directly constrains new admissions.`,
    operationalImpact: `With ${facts.capacity.recoverableBeds} recoverable beds and a ${risk} capacity risk, each hour of unresolved ${bottleneckLabel} delay costs roughly ${Math.ceil(primary.avgDelayHours * 0.6)} bed-hours of usable capacity. Emergency admissions are being deferred, increasing ED boarding time.`,
    priority: primary.severity >= 80 ? 'CRITICAL' : primary.severity >= 60 ? 'HIGH' : primary.severity >= 40 ? 'MEDIUM' : 'LOW',
    recommendedAction:
      primary.type === 'INSURANCE'
        ? `Add 2 dedicated insurance authorization staff and pre-stage approvals for the top ${Math.min(5, bedsBlocked)} delayed cases to clear the queue within 4 hours.`
        : primary.type === 'BILLING'
        ? `Stand up a parallel billing review desk and batch-clear ${Math.min(5, bedsBlocked)} highest-impact cases before noon.`
        : primary.type === 'PHARMACY'
        ? `Deploy a discharge pharmacist to round on the ${bedsBlocked} delayed patients and reconcile medications at bedside.`
        : primary.type === 'TRANSPORT'
        ? `Contract 2 additional non-emergency transport units for the next 6 hours to clear the discharge queue.`
        : primary.type === 'LAB'
        ? `Prioritize pending discharge labs in the core laboratory and add a results-review huddle every 30 minutes.`
        : primary.type === 'DOCTOR'
        ? `Page attending physicians to batch-complete discharge sign-offs for the ${bedsBlocked} pending cases within 2 hours.`
        : `Coordinate family counselling sessions for the ${bedsBlocked} delayed patients within the next 4 hours.`,
    expectedBenefit: `Expected to recover ${Math.min(bedsBlocked, Math.ceil(facts.capacity.recoverableBeds * 0.6))} beds within 4 hours, reducing capacity risk from ${risk} to ${risk === 'HIGH' ? 'MEDIUM' : 'LOW'} and freeing roughly ${Math.ceil(primary.avgDelayHours * bedsBlocked * 0.5)} bed-hours.`,
    source: 'fallback',
  };
}

function buildFallbackRecommendations(facts: StructuredFacts): AIRecommendation[] {
  const sorted = [...facts.bottlenecks].sort((a, b) => b.severity - a.severity);
  const recs: AIRecommendation[] = [];
  const top = sorted[0];
  const second = sorted[1];
  const third = sorted[2];

  if (top) {
    recs.push({
      priority: 1,
      title: `Resolve ${top.label} bottleneck`,
      body: `${top.label} is blocking ${top.bedsBlocked} beds with a ${top.avgDelayHours.toFixed(1)}h average delay. Stand up a dedicated task force to clear the ${top.delays} pending/delayed cases within the next 4 hours.`,
      expectedImpact: `+${Math.min(top.bedsBlocked, Math.ceil(facts.capacity.recoverableBeds * 0.6))} beds recovered, ${top.avgDelayHours.toFixed(1)}h \u2192 1.0h avg delay`,
      source: 'fallback',
    });
  }
  if (second) {
    recs.push({
      priority: 2,
      title: `Targeted ${second.label} acceleration`,
      body: `Run a parallel workstream for ${second.label}: ${second.delays} cases currently waiting, ${second.bedsBlocked} beds tied up. Assign ${Math.max(1, Math.ceil(second.delays / 4))} additional FTE to triage the queue.`,
      expectedImpact: `+${Math.min(second.bedsBlocked, 4)} beds recovered, ~${(second.avgDelayHours * 0.7).toFixed(1)}h delay reduction`,
      source: 'fallback',
    });
  }
  recs.push({
    priority: 3,
    title: 'Establish daily recovery huddle',
    body: `Institute a 15-minute capacity recovery huddle at 08:00 and 14:00 reviewing the top ${Math.min(10, facts.capacity.recoverableBeds)} recoverable cases. Use the priority queue to assign owners with 2-hour resolution targets.`,
    expectedImpact: `Sustained ${Math.round(facts.capacity.bedRecoveryScore * 0.1)}-point bed recovery score improvement within 24h`,
    source: 'fallback',
  });
  return recs;
}

function buildFallbackAnswer(question: string, facts: StructuredFacts): string {
  const q = question.toLowerCase();
  const top = facts.bottlenecks[0];

  if (q.includes('checkpoint') && q.includes('most delay')) {
    return top
      ? `**${top.label}** is currently causing the most delay, with **${top.delays} delayed cases**, an average delay of **${top.avgDelayHours.toFixed(1)} hours**, and **${top.bedsBlocked} beds blocked**. Prioritizing this checkpoint will unlock the fastest capacity recovery.`
      : 'No active checkpoint delays detected.';
  }
  if (q.includes('recover') && q.includes('fastest')) {
    const sorted = [...facts.topDelayedCases].sort((a, b) => a.delayMinutes - b.delayMinutes);
    if (sorted.length === 0) return 'No recoverable beds currently in the queue.';
    const fast = sorted.slice(0, 3).map((c) => `${c.patientCode} (${c.department}, ${c.bottleneck ?? 'general'})`).join(', ');
    return `The fastest beds to recover are: ${fast}. These cases have the shortest outstanding delay and can likely be discharged within 1 hour once the bottleneck is cleared.`;
  }
  if (q.includes('capacity risk') || (q.includes('why') && q.includes('high'))) {
    return `Capacity risk is **${facts.capacity.capacityRisk}** because there are **${facts.capacity.recoverableBeds} recoverable beds** with an average delay of **${facts.capacity.averageDelayHours.toFixed(1)} hours**${top ? ` and ${top.label} is the dominant bottleneck` : ''}. The bed recovery score is ${facts.capacity.bedRecoveryScore}/100.`;
  }
  if (q.includes('insurance staff') || q.includes('staff')) {
    return `Adding 2 insurance staff typically reduces insurance delays by ~60% and average delay by ~50%. Based on the current ${facts.capacity.recoverableBeds} recoverable beds and ${top?.label ?? 'bottleneck'} being the top constraint, this should recover roughly ${Math.min(6, Math.ceil(facts.capacity.recoverableBeds * 0.6))} beds within 4 hours. Use the What-If Simulator to test the exact impact.`;
  }
  if (q.includes('department') && q.includes('highest')) {
    const byDept = new Map<string, number>();
    facts.topDelayedCases.forEach((c) => byDept.set(c.department, (byDept.get(c.department) ?? 0) + 1));
    const topDept = [...byDept.entries()].sort((a, b) => b[1] - a[1])[0];
    return topDept
      ? `**${topDept[0]}** has the highest recovery opportunity, with ${topDept[1]} delayed discharge cases currently in queue. Focus your task force here first.`
      : 'No department-level delay concentration detected.';
  }
  return `Based on current facts: ${facts.capacity.recoverableBeds} recoverable beds, ${facts.capacity.averageDelayHours.toFixed(1)}h average delay, ${facts.capacity.capacityRisk} capacity risk. Top bottleneck: ${top?.label ?? 'none'}. Ask a more specific question for detailed guidance, or open the What-If Simulator to model interventions.`;
}
