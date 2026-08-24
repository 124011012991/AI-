import { db } from '@/lib/db';
import { ok, err } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const existing = await db.alert.findUnique({ where: { id } });
  if (!existing) return err('Alert not found', 404);

  const updated = await db.alert.update({
    where: { id },
    data: { acknowledged: true },
  });
  return ok(updated);
}
