import { beforeEach, describe, expect, it } from 'vitest';
import { request, withId, world } from '../helpers/api';
import { POST as signup } from '@/app/api/auth/signup/route';
import { DELETE as removeList, GET as getList, PATCH as renameList } from '@/app/api/lists/[id]/route';
import { POST as addItem } from '@/app/api/lists/[id]/items/route';
import { GET as getLists, POST as createList } from '@/app/api/lists/route';
import { PATCH as updateItem } from '@/app/api/items/[id]/route';

async function newList(name: string) {
  const res = await createList(request('POST', { name }));
  return (await res.json()) as { id: string; name: string; open_count: number };
}

beforeEach(async () => {
  world.reset();
  await signup(request('POST', { email: 'a@example.com', password: 'secret123' }));
});

describe('lists', () => {
  it('creates a list with zero open items', async () => {
    const res = await createList(request('POST', { name: '  Groceries ' }));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ name: 'Groceries', open_count: 0 });
  });

  it('rejects an empty name', async () => {
    const res = await createList(request('POST', { name: '' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.fields.name).toBe('List name is required.');
  });

  it('returns lists newest first with their open counts', async () => {
    const first = await newList('First');
    const second = await newList('Second');
    await addItem(request('POST', { text: 'one' }), withId(first.id));
    const done = await (await addItem(request('POST', { text: 'two' }), withId(first.id))).json();
    await updateItem(request('PATCH', { done: true }), withId(done.id));

    const lists = await (await getLists()).json();
    expect(lists.map((l: { name: string }) => l.name)).toEqual(['Second', 'First']);
    expect(lists.find((l: { id: string }) => l.id === first.id).open_count).toBe(1);
    expect(lists.find((l: { id: string }) => l.id === second.id).open_count).toBe(0);
  });

  it('renames a list', async () => {
    const list = await newList('Old');
    const res = await renameList(request('PATCH', { name: 'New' }), withId(list.id));
    expect(res.status).toBe(200);
    expect((await res.json()).name).toBe('New');
  });

  it('deletes a list together with its items', async () => {
    const list = await newList('Temp');
    await addItem(request('POST', { text: 'one' }), withId(list.id));
    expect((await removeList(request('DELETE'), withId(list.id))).status).toBe(204);
    expect((await getList(request('GET'), withId(list.id))).status).toBe(404);
    expect(world.tables.items).toHaveLength(0);
  });

  it('returns 404 for a malformed id', async () => {
    expect((await getList(request('GET'), withId('not-a-uuid'))).status).toBe(404);
  });
});
