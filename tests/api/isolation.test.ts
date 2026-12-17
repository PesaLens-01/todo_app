import { beforeEach, describe, expect, it } from 'vitest';
import { request, withId, world } from '../helpers/api';
import { POST as logout } from '@/app/api/auth/logout/route';
import { POST as signup } from '@/app/api/auth/signup/route';
import { DELETE as removeItem, PATCH as updateItem } from '@/app/api/items/[id]/route';
import { DELETE as clearDone, GET as getItems, POST as addItem } from '@/app/api/lists/[id]/items/route';
import { PUT as reorder } from '@/app/api/lists/[id]/items/order/route';
import { DELETE as removeList, GET as getList, PATCH as renameList } from '@/app/api/lists/[id]/route';
import { GET as getLists, POST as createList } from '@/app/api/lists/route';

let listId: string;
let itemId: string;

beforeEach(async () => {
  world.reset();
  await signup(request('POST', { email: 'alice@example.com', password: 'secret123' }));
  listId = (await (await createList(request('POST', { name: 'Private' }))).json()).id;
  itemId = (await (await addItem(request('POST', { text: 'secret' }), withId(listId))).json()).id;
  await logout();
  await signup(request('POST', { email: 'bob@example.com', password: 'secret123' }));
});

describe('another user', () => {
  it('sees none of the other account\'s lists', async () => {
    expect(await (await getLists()).json()).toEqual([]);
  });

  it('gets 404 for every list operation on someone else\'s list', async () => {
    expect((await getList(request('GET'), withId(listId))).status).toBe(404);
    expect((await renameList(request('PATCH', { name: 'Mine now' }), withId(listId))).status).toBe(404);
    expect((await removeList(request('DELETE'), withId(listId))).status).toBe(404);
    expect((await getItems(request('GET'), withId(listId))).status).toBe(404);
  });

  it('cannot add items to someone else\'s list', async () => {
    const res = await addItem(request('POST', { text: 'sneaky' }), withId(listId));
    expect(res.status).toBe(404);
    expect(world.tables.items).toHaveLength(1);
  });

  it('gets 404 when editing or deleting someone else\'s item', async () => {
    expect((await updateItem(request('PATCH', { done: true }), withId(itemId))).status).toBe(404);
    expect((await removeItem(request('DELETE'), withId(itemId))).status).toBe(404);
  });

  it('cannot reorder or clear completed items on someone else\'s list', async () => {
    const reordered = await reorder(request('PUT', { item_ids: [itemId] }), withId(listId));
    const cleared = await clearDone(
      new Request('http://localhost/x?done=true', { method: 'DELETE' }),
      withId(listId),
    );
    expect(reordered.status).toBe(404);
    expect(cleared.status).toBe(404);
  });

  it('cannot set a due date on someone else\'s item', async () => {
    const res = await updateItem(request('PATCH', { due_date: '2026-12-31' }), withId(itemId));
    expect(res.status).toBe(404);
    expect(world.tables.items[0].due_date).toBeNull();
  });

  it('leaves the original data untouched after all those attempts', async () => {
    await renameList(request('PATCH', { name: 'Mine now' }), withId(listId));
    await removeList(request('DELETE'), withId(listId));
    await updateItem(request('PATCH', { text: 'changed', done: true }), withId(itemId));
    await removeItem(request('DELETE'), withId(itemId));

    expect(world.tables.lists).toMatchObject([{ id: listId, name: 'Private' }]);
    expect(world.tables.items).toMatchObject([{ id: itemId, text: 'secret', done: false }]);
  });
});

describe('signed-out visitor', () => {
  beforeEach(async () => {
    await logout();
  });

  it('gets 401 from every data endpoint', async () => {
    const responses = await Promise.all([
      getLists(),
      createList(request('POST', { name: 'x' })),
      getList(request('GET'), withId(listId)),
      renameList(request('PATCH', { name: 'x' }), withId(listId)),
      removeList(request('DELETE'), withId(listId)),
      getItems(request('GET'), withId(listId)),
      addItem(request('POST', { text: 'x' }), withId(listId)),
      updateItem(request('PATCH', { done: true }), withId(itemId)),
      removeItem(request('DELETE'), withId(itemId)),
      reorder(request('PUT', { item_ids: [itemId] }), withId(listId)),
      clearDone(new Request('http://localhost/x?done=true', { method: 'DELETE' }), withId(listId)),
    ]);
    expect(responses.map((r) => r.status)).toEqual(Array(11).fill(401));
  });
});
