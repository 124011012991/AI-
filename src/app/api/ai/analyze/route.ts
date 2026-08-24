import { runAIAnalysis } from '@/lib/ai/zai';
import { buildStructuredFacts, ok, err } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const facts = await buildStructuredFacts();
    const result = await runAIAnalysis(facts);
    return ok(result);
  } catch (e) {
    return err(e instanceof Error ? e.message : 'AI analysis failed', 500);
  }
}
