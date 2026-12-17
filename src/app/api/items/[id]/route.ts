import { requireUser } from '@/lib/auth';
import { deleteItem, updateItem } from '@/lib/data';
import { handle } from '@/lib/errors';
import { parseId, readJson, validateItemUpdate } from '@/lib/validation';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (req: Request, { params }: Context) => {
  const { supabase, user } = await requireUser();
  const id = parseId((await params).id);
  const patch = validateItemUpdate(await readJson(req));
  return Response.json(await updateItem(supabase, user.id, id, patch));
});

export const DELETE = handle(async (_req: Request, { params }: Context) => {
  const { supabase, user } = await requireUser();
  const id = parseId((await params).id);
  await deleteItem(supabase, user.id, id);
  return new Response(null, { status: 204 });
});
