import { runAIRecommendations } from '@/lib/ai/zai';
import { buildStructuredFacts, ok, err } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const facts = await buildStructuredFacts();
    const recommendations = await runAIRecommendations(facts);
    return ok({ recommendations });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'AI recommend failed', 500);
  }
}
