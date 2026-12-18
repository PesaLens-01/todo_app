import { requireUser } from '@/lib/auth';
import { deleteList, getList, renameList } from '@/lib/data';
import { handle } from '@/lib/errors';
import { parseId, readJson, validateListInput } from '@/lib/validation';

type Context = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Context) => {
  const { supabase, user } = await requireUser();
  const id = parseId((await params).id);
  return Response.json(await getList(supabase, user.id, id));
});

export const PATCH = handle(async (req: Request, { params }: Context) => {
  const { supabase, user } = await requireUser();
  const id = parseId((await params).id);
  const { name } = validateListInput(await readJson(req));
  return Response.json(await renameList(supabase, user.id, id, name));
});

export const DELETE = handle(async (_req: Request, { params }: Context) => {
  const { supabase, user } = await requireUser();
  const id = parseId((await params).id);
  await deleteList(supabase, user.id, id);
  return new Response(null, { status: 204 });
});
