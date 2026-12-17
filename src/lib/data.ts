import { notFound, validationError } from './errors';
import type { Supabase } from './supabase';

export type ListRow = { id: string; name: string; created_at: string };
export type List = ListRow & { open_count: number };
export type Item = {
  id: string;
  list_id: string;
  text: string;
  done: boolean;
  due_date: string | null;
  created_at: string;
};

const LIST_COLUMNS = 'id, name, created_at';
const ITEM_COLUMNS = 'id, list_id, text, done, due_date, created_at';

function unwrap<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

async function openCounts(sb: Supabase, userId: string, listId?: string) {
  let query = sb.from('items').select('list_id').eq('user_id', userId).eq('done', false);
  if (listId) query = query.eq('list_id', listId);
  const rows = unwrap(await query) as { list_id: string }[];

  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.list_id, (counts.get(row.list_id) ?? 0) + 1);
  return counts;
}

async function withCount(sb: Supabase, userId: string, list: ListRow): Promise<List> {
  const counts = await openCounts(sb, userId, list.id);
  return { ...list, open_count: counts.get(list.id) ?? 0 };
}

export async function listLists(sb: Supabase, userId: string): Promise<List[]> {
  const rows = unwrap(
    await sb
      .from('lists')
      .select(LIST_COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  ) as ListRow[];
  const counts = await openCounts(sb, userId);
  return rows.map((row) => ({ ...row, open_count: counts.get(row.id) ?? 0 }));
}

async function findList(sb: Supabase, userId: string, id: string): Promise<ListRow> {
  const row = unwrap(
    await sb.from('lists').select(LIST_COLUMNS).eq('id', id).eq('user_id', userId).maybeSingle(),
  ) as ListRow | null;
  if (!row) throw notFound();
  return row;
}

export async function getList(sb: Supabase, userId: string, id: string) {
  return withCount(sb, userId, await findList(sb, userId, id));
}

export async function createList(sb: Supabase, userId: string, name: string): Promise<List> {
  const row = unwrap(
    await sb.from('lists').insert({ name, user_id: userId }).select(LIST_COLUMNS).single(),
  ) as ListRow;
  return { ...row, open_count: 0 };
}

export async function renameList(sb: Supabase, userId: string, id: string, name: string) {
  const row = unwrap(
    await sb
      .from('lists')
      .update({ name })
      .eq('id', id)
      .eq('user_id', userId)
      .select(LIST_COLUMNS)
      .maybeSingle(),
  ) as ListRow | null;
  if (!row) throw notFound();
  return withCount(sb, userId, row);
}

export async function deleteList(sb: Supabase, userId: string, id: string) {
  const rows = unwrap(
    await sb.from('lists').delete().eq('id', id).eq('user_id', userId).select('id'),
  ) as { id: string }[];
  if (rows.length === 0) throw notFound();
}

export async function listItems(sb: Supabase, userId: string, listId: string): Promise<Item[]> {
  await findList(sb, userId, listId);
  return unwrap(
    await sb
      .from('items')
      .select(ITEM_COLUMNS)
      .eq('list_id', listId)
      .eq('user_id', userId)
      .order('done', { ascending: true })
      .order('position', { ascending: true })
      .order('created_at', { ascending: true }),
  ) as Item[];
}

export async function createItem(
  sb: Supabase,
  userId: string,
  listId: string,
  input: { text: string; due_date: string | null },
): Promise<Item> {
  await findList(sb, userId, listId);
  const last = unwrap(
    await sb
      .from('items')
      .select('position')
      .eq('list_id', listId)
      .eq('user_id', userId)
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ) as { position: number } | null;

  return unwrap(
    await sb
      .from('items')
      .insert({
        list_id: listId,
        user_id: userId,
        text: input.text,
        due_date: input.due_date,
        position: (last?.position ?? 0) + 1,
      })
      .select(ITEM_COLUMNS)
      .single(),
  ) as Item;
}

export async function updateItem(
  sb: Supabase,
  userId: string,
  id: string,
  patch: { text?: string; done?: boolean; due_date?: string | null },
): Promise<Item> {
  const row = unwrap(
    await sb
      .from('items')
      .update(patch)
      .eq('id', id)
      .eq('user_id', userId)
      .select(ITEM_COLUMNS)
      .maybeSingle(),
  ) as Item | null;
  if (!row) throw notFound();
  return row;
}

export async function deleteItem(sb: Supabase, userId: string, id: string) {
  const rows = unwrap(
    await sb.from('items').delete().eq('id', id).eq('user_id', userId).select('id'),
  ) as { id: string }[];
  if (rows.length === 0) throw notFound();
}

export async function reorderItems(sb: Supabase, userId: string, listId: string, itemIds: string[]) {
  await findList(sb, userId, listId);
  const { error } = await sb.rpc('reorder_items', { p_list_id: listId, p_item_ids: itemIds });
  if (!error) return;
  if (error.message.includes('order_mismatch')) {
    throw validationError({ item_ids: 'The order must include every item in the list exactly once.' });
  }
  throw new Error(error.message);
}

export async function clearCompleted(sb: Supabase, userId: string, listId: string) {
  await findList(sb, userId, listId);
  const rows = unwrap(
    await sb
      .from('items')
      .delete()
      .eq('list_id', listId)
      .eq('user_id', userId)
      .eq('done', true)
      .select('id'),
  ) as { id: string }[];
  return rows.length;
}
