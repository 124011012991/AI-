import { runAIQuery } from '@/lib/ai/zai';
import { buildStructuredFacts, ok, err } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: { question?: string };
  try {
    body = await request.json();
  } catch {
    return err('Invalid JSON body', 400);
  }
  if (!body.question || typeof body.question !== 'string' || body.question.trim().length === 0) {
    return err('Missing "question" field', 400);
  }
  try {
    const facts = await buildStructuredFacts();
    const { answer, source } = await runAIQuery(body.question.trim(), facts);
    return ok({ answer, source });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'AI query failed', 500);
  }
}
