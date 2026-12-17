import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

const migration = (name: string) =>
  readFileSync(new URL(`../../supabase/migrations/${name}`, import.meta.url), 'utf8');

const alice = '11111111-1111-4111-8111-111111111111';
const bob = '22222222-2222-4222-8222-222222222222';

let db: PGlite;

async function asUser(id: string | null) {
  await db.exec('reset role');
  if (id) {
    await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [id]);
    await db.exec('set role authenticated');
  }
}

async function ids(sql: string, params: unknown[] = []) {
  const res = await db.query<{ id: string }>(sql, params);
  return res.rows.map((r) => r.id);
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated;
    grant execute on function auth.uid() to authenticated;
  `);
  await db.exec(migration('0001_init.sql'));
  await db.exec(migration('0002_due_dates_and_ordering.sql'));
  await db.exec('grant all on all tables in schema public to authenticated');
  await db.query('insert into auth.users (id) values ($1), ($2)', [alice, bob]);
});

describe('row level security', () => {
  let listId: string;
  let itemIds: string[];

  beforeAll(async () => {
    await asUser(alice);
    const list = await db.query<{ id: string }>(
      `insert into public.lists (name) values ('Private') returning id`,
    );
    listId = list.rows[0].id;
    for (const [i, text] of ['a', 'b', 'c'].entries()) {
      await db.query(
        `insert into public.items (list_id, text, position) values ($1, $2, $3)`,
        [listId, text, i + 1],
      );
    }
    itemIds = await ids('select id from public.items order by position');
  });

  it('fills user_id from the signed-in user', async () => {
    const res = await db.query<{ user_id: string }>('select user_id from public.lists');
    expect(res.rows[0].user_id).toBe(alice);
  });

  it('hides everything from another user', async () => {
    await asUser(bob);
    expect(await ids('select id from public.lists')).toEqual([]);
    expect(await ids('select id from public.items')).toEqual([]);
  });

  it('blocks another user from updating or deleting', async () => {
    await asUser(bob);
    const upd = await db.query(`update public.lists set name = 'Mine' where id = $1 returning id`, [listId]);
    const del = await db.query(`delete from public.items where list_id = $1 returning id`, [listId]);
    expect(upd.rows).toHaveLength(0);
    expect(del.rows).toHaveLength(0);
  });

  it('blocks another user from adding items to the list', async () => {
    await asUser(bob);
    await expect(
      db.query(`insert into public.items (list_id, text) values ($1, 'sneaky')`, [listId]),
    ).rejects.toThrow();
  });

  it('blocks writing a row as someone else', async () => {
    await asUser(bob);
    await expect(
      db.query(`insert into public.lists (name, user_id) values ('x', $1)`, [alice]),
    ).rejects.toThrow();
  });

  it('rejects names and text outside the allowed length', async () => {
    await asUser(alice);
    await expect(db.query(`insert into public.lists (name) values ('')`)).rejects.toThrow();
    await expect(
      db.query(`insert into public.items (list_id, text) values ($1, $2)`, [listId, 'x'.repeat(501)]),
    ).rejects.toThrow();
  });

  it('stores a due date and defaults done to false', async () => {
    await asUser(alice);
    const res = await db.query<{ done: boolean; due_date: string | null }>(
      `insert into public.items (list_id, text, due_date) values ($1, 'dated', '2026-12-25')
       returning done, to_char(due_date, 'YYYY-MM-DD') as due_date`,
      [listId],
    );
    expect(res.rows[0]).toEqual({ done: false, due_date: '2026-12-25' });
    await db.query(`delete from public.items where text = 'dated'`);
  });

  describe('reorder_items', () => {
    const reorder = (list: string, order: string[]) =>
      db.query('select public.reorder_items($1, $2::uuid[])', [list, order]);
    const currentOrder = () => ids('select id from public.items order by position');

    it('saves a new order', async () => {
      await asUser(alice);
      const [a, b, c] = itemIds;
      await reorder(listId, [c, a, b]);
      expect(await currentOrder()).toEqual([c, a, b]);
    });

    it('rejects a partial, duplicated or foreign id list', async () => {
      await asUser(alice);
      const [a, b] = itemIds;
      const before = await currentOrder();
      await expect(reorder(listId, [a, b])).rejects.toThrow(/order_mismatch/);
      await expect(reorder(listId, [a, a, b])).rejects.toThrow(/order_mismatch/);
      await expect(reorder(listId, [a, b, bob])).rejects.toThrow(/order_mismatch/);
      expect(await currentOrder()).toEqual(before);
    });

    it('does nothing for another user', async () => {
      await asUser(bob);
      await expect(reorder(listId, itemIds)).rejects.toThrow(/order_mismatch/);
    });
  });

  it('deletes items together with their list', async () => {
    await asUser(alice);
    await db.query('delete from public.lists where id = $1', [listId]);
    expect(await ids('select id from public.items')).toEqual([]);
  });
});
