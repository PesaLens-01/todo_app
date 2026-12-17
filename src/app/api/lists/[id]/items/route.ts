import { requireUser } from '@/lib/auth';
import { createItem, listItems } from '@/lib/data';
import { handle } from '@/lib/errors';
import { parseId, readJson, validateItemInput } from '@/lib/validation';

type Context = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Context) => {
  const { supabase, user } = await requireUser();
  const listId = parseId((await params).id);
  return Response.json(await listItems(supabase, user.id, listId));
});

export const POST = handle(async (req: Request, { params }: Context) => {
  const { supabase, user } = await requireUser();
  const listId = parseId((await params).id);
  const { text } = validateItemInput(await readJson(req));
  const item = await createItem(supabase, user.id, listId, text);
  return Response.json(item, { status: 201 });
});
