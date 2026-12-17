import { beforeEach, describe, expect, it } from 'vitest';
import { request, withId, world } from '../helpers/api';
import { POST as signup } from '@/app/api/auth/signup/route';
import { GET as getItems, POST as addItem } from '@/app/api/lists/[id]/items/route';
import { GET as getList } from '@/app/api/lists/[id]/route';
import { POST as createList } from '@/app/api/lists/route';
import { DELETE as removeItem, PATCH as updateItem } from '@/app/api/items/[id]/route';

let listId: string;

async function newItem(text: string) {
  const res = await addItem(request('POST', { text }), withId(listId));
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
