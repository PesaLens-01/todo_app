import { requireUser } from '@/lib/auth';
import { createList, listLists } from '@/lib/data';
import { handle } from '@/lib/errors';
import { readJson, validateListInput } from '@/lib/validation';

export const GET = handle(async () => {
  const { supabase, user } = await requireUser();
  return Response.json(await listLists(supabase, user.id));
});

export const POST = handle(async (req: Request) => {
  const { supabase, user } = await requireUser();
  const { name } = validateListInput(await readJson(req));
  const list = await createList(supabase, user.id, name);
  return Response.json(list, { status: 201 });
});
