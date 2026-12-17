import { requireUser } from '@/lib/auth';
import { reorderItems } from '@/lib/data';
import { handle } from '@/lib/errors';
import { parseId, readJson, validateOrder } from '@/lib/validation';

type Context = { params: Promise<{ id: string }> };

export const PUT = handle(async (req: Request, { params }: Context) => {
  const { supabase, user } = await requireUser();
  const listId = parseId((await params).id);
  const { item_ids } = validateOrder(await readJson(req));
  await reorderItems(supabase, user.id, listId, item_ids);
  return new Response(null, { status: 204 });
});
