import { requireUser } from '@/lib/auth';
import { clearCompleted, createItem, listItems } from '@/lib/data';
import { handle, validationError } from '@/lib/errors';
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
  const input = validateItemInput(await readJson(req));
  const item = await createItem(supabase, user.id, listId, input);
  return Response.json(item, { status: 201 });
});

export const DELETE = handle(async (req: Request, { params }: Context) => {
  const { supabase, user } = await requireUser();
  const listId = parseId((await params).id);
  if (new URL(req.url).searchParams.get('done') !== 'true') {
    throw validationError({ done: 'Send ?done=true to clear completed items.' });
  }
  const deleted = await clearCompleted(supabase, user.id, listId);
  return Response.json({ deleted });
});
