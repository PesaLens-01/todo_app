import { beforeEach, describe, expect, it } from 'vitest';
import { request, withId, world } from '../helpers/api';
import { POST as signup } from '@/app/api/auth/signup/route';
import { DELETE as clearDone, GET as getItems, POST as addItem } from '@/app/api/lists/[id]/items/route';
import { PUT as reorder } from '@/app/api/lists/[id]/items/order/route';
import { GET as getList } from '@/app/api/lists/[id]/route';
import { POST as createList } from '@/app/api/lists/route';
import { DELETE as removeItem, PATCH as updateItem } from '@/app/api/items/[id]/route';

let listId: string;

async function newItem(text: string, extra: Record<string, unknown> = {}) {
  const res = await addItem(request('POST', { text, ...extra }), withId(listId));
  return (await res.json()) as { id: string; text: string; done: boolean };
}

beforeEach(async () => {
  world.reset();
  await signup(request('POST', { email: 'a@example.com', password: 'secret123' }));
  listId = (await (await createList(request('POST', { name: 'Tasks' }))).json()).id;
});

describe('items', () => {
  it('adds an item that starts open', async () => {
    const res = await addItem(request('POST', { text: ' Buy milk ' }), withId(listId));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ text: 'Buy milk', done: false, list_id: listId });
  });

  it('rejects empty text', async () => {
    const res = await addItem(request('POST', { text: ' ' }), withId(listId));
    expect(res.status).toBe(400);
  });

  it('edits the text', async () => {
    const item = await newItem('Old');
    const res = await updateItem(request('PATCH', { text: 'New' }), withId(item.id));
    expect((await res.json()).text).toBe('New');
  });

  it('marks an item done and open again', async () => {
    const item = await newItem('Task');
    const done = await updateItem(request('PATCH', { done: true }), withId(item.id));
    expect((await done.json()).done).toBe(true);
    const open = await updateItem(request('PATCH', { done: false }), withId(item.id));
    expect((await open.json()).done).toBe(false);
  });

  it('lists open items before done ones', async () => {
    const a = await newItem('a');
    await newItem('b');
    await newItem('c');
    await updateItem(request('PATCH', { done: true }), withId(a.id));

    const items = await (await getItems(request('GET'), withId(listId))).json();
    expect(items.map((i: { text: string }) => i.text)).toEqual(['b', 'c', 'a']);
  });

  it('keeps the list open count in step', async () => {
    const a = await newItem('a');
    await newItem('b');
    const count = async () =>
      (await (await getList(request('GET'), withId(listId))).json()).open_count;

    expect(await count()).toBe(2);
    await updateItem(request('PATCH', { done: true }), withId(a.id));
    expect(await count()).toBe(1);
    await removeItem(request('DELETE'), withId(a.id));
    expect(await count()).toBe(1);
  });

  it('deletes an item', async () => {
    const item = await newItem('gone');
    expect((await removeItem(request('DELETE'), withId(item.id))).status).toBe(204);
    expect((await removeItem(request('DELETE'), withId(item.id))).status).toBe(404);
  });

  it('rejects an empty update body', async () => {
    const item = await newItem('x');
    const res = await updateItem(request('PATCH', {}), withId(item.id));
    expect(res.status).toBe(400);
  });
});

describe('due dates', () => {
  it('stores a due date on create and returns null when none is given', async () => {
    const dated = await newItem('dated', { due_date: '2026-12-31' });
    const plain = await newItem('plain');
    expect(dated).toMatchObject({ due_date: '2026-12-31' });
    expect(plain).toMatchObject({ due_date: null });
  });

  it('sets, changes and clears a due date', async () => {
    const item = await newItem('task');
    const set = await updateItem(request('PATCH', { due_date: '2027-01-15' }), withId(item.id));
    expect((await set.json()).due_date).toBe('2027-01-15');
    const cleared = await updateItem(request('PATCH', { due_date: null }), withId(item.id));
    expect((await cleared.json()).due_date).toBeNull();
  });

  it('rejects an impossible date on create and on update', async () => {
    const created = await addItem(request('POST', { text: 'x', due_date: '2026-02-30' }), withId(listId));
    expect(created.status).toBe(400);
    const item = await newItem('y');
    const updated = await updateItem(request('PATCH', { due_date: 'soon' }), withId(item.id));
    expect(updated.status).toBe(400);
  });

  it('keeps the text and done flag when only the date changes', async () => {
    const item = await newItem('keep me');
    await updateItem(request('PATCH', { done: true }), withId(item.id));
    const res = await updateItem(request('PATCH', { due_date: '2026-12-24' }), withId(item.id));
    expect(await res.json()).toMatchObject({ text: 'keep me', done: true, due_date: '2026-12-24' });
  });
});

describe('reordering', () => {
  const textsInOrder = async () =>
    (await (await getItems(request('GET'), withId(listId))).json()).map((i: { text: string }) => i.text);

  it('appends new items at the end', async () => {
    await newItem('a');
    await newItem('b');
    await newItem('c');
    expect(await textsInOrder()).toEqual(['a', 'b', 'c']);
  });

  it('saves a new order and returns it on the next read', async () => {
    const a = await newItem('a');
    const b = await newItem('b');
    const c = await newItem('c');
    const res = await reorder(request('PUT', { item_ids: [c.id, a.id, b.id] }), withId(listId));
    expect(res.status).toBe(204);
    expect(await textsInOrder()).toEqual(['c', 'a', 'b']);
  });

  it('puts a new item after a reordered list', async () => {
    const a = await newItem('a');
    const b = await newItem('b');
    await reorder(request('PUT', { item_ids: [b.id, a.id] }), withId(listId));
    await newItem('c');
    expect(await textsInOrder()).toEqual(['b', 'a', 'c']);
  });

  it('still shows done items after open ones', async () => {
    const a = await newItem('a');
    const b = await newItem('b');
    await updateItem(request('PATCH', { done: true }), withId(a.id));
    await reorder(request('PUT', { item_ids: [a.id, b.id] }), withId(listId));
    expect(await textsInOrder()).toEqual(['b', 'a']);
  });

  it('rejects a partial, duplicated or unknown id list and changes nothing', async () => {
    const a = await newItem('a');
    await newItem('b');
    const stranger = '99999999-9999-4999-8999-999999999999';
    for (const item_ids of [[a.id], [a.id, a.id], [a.id, stranger]]) {
      const res = await reorder(request('PUT', { item_ids }), withId(listId));
      expect(res.status).toBe(400);
    }
    expect(await textsInOrder()).toEqual(['a', 'b']);
  });

  it('returns 404 for a list that does not exist', async () => {
    const res = await reorder(
      request('PUT', { item_ids: [] }),
      withId('99999999-9999-4999-8999-999999999999'),
    );
    expect(res.status).toBe(404);
  });
});

describe('clear completed', () => {
  const clear = (query: string) =>
    clearDone(
      new Request(`http://localhost/api/lists/${listId}/items${query}`, { method: 'DELETE' }),
      withId(listId),
    );

  it('deletes only the done items and reports how many', async () => {
    const a = await newItem('a');
    const b = await newItem('b');
    await newItem('c');
    await updateItem(request('PATCH', { done: true }), withId(a.id));
    await updateItem(request('PATCH', { done: true }), withId(b.id));

    const res = await clear('?done=true');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: 2 });
    const left = await (await getItems(request('GET'), withId(listId))).json();
    expect(left.map((i: { text: string }) => i.text)).toEqual(['c']);
  });

  it('reports zero when nothing is done', async () => {
    await newItem('open');
    expect(await (await clear('?done=true')).json()).toEqual({ deleted: 0 });
  });

  it('refuses to run without ?done=true so a stray call cannot wipe the list', async () => {
    await newItem('a');
    expect((await clear('')).status).toBe(400);
    expect((await clear('?done=false')).status).toBe(400);
    expect(world.tables.items).toHaveLength(1);
  });
});
