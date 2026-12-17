type Row = Record<string, any>;
type User = { id: string; email: string; password: string };

class Query implements PromiseLike<{ data: any; error: any }> {
  private action: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private payload: Row = {};
  private filters: [string, unknown][] = [];
  private sorts: { column: string; ascending: boolean }[] = [];
  private returning = false;
  private max: number | null = null;
  private mode: 'many' | 'one' | 'maybe' = 'many';

  constructor(private world: FakeWorld, private table: string) {}

  select(_columns?: string) {
    this.returning = true;
    return this;
  }
  insert(payload: Row) {
    this.action = 'insert';
    this.payload = payload;
    return this;
  }
  update(payload: Row) {
    this.action = 'update';
    this.payload = payload;
    return this;
  }
  delete() {
    this.action = 'delete';
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push([column, value]);
    return this;
  }
  order(column: string, opts: { ascending: boolean }) {
    this.sorts.push({ column, ascending: opts.ascending });
    return this;
  }
  limit(count: number) {
    this.max = count;
    return this;
  }
  single() {
    this.mode = 'one';
    return this;
  }
  maybeSingle() {
    this.mode = 'maybe';
    return this;
  }

  then<R1, R2>(
    onFulfilled?: (value: { data: any; error: any }) => R1 | PromiseLike<R1>,
    onRejected?: (reason: any) => R2 | PromiseLike<R2>,
  ) {
    return Promise.resolve(this.run()).then(onFulfilled, onRejected);
  }

  private run() {
    const rows = this.world.tables[this.table];
    const matches = rows.filter((row) => this.filters.every(([c, v]) => row[c] === v));
    let result: Row[];

    if (this.action === 'insert') {
      const row = {
        id: this.world.newId(),
        created_at: this.world.tick(),
        ...(this.table === 'items' ? { done: false, due_date: null, position: 0 } : {}),
        ...this.payload,
      };
      rows.push(row);
      result = [row];
    } else if (this.action === 'update') {
      matches.forEach((row) => Object.assign(row, this.payload));
      result = matches;
    } else if (this.action === 'delete') {
      this.world.tables[this.table] = rows.filter((row) => !matches.includes(row));
      if (this.table === 'lists') {
        const gone = matches.map((row) => row.id);
        this.world.tables.items = this.world.tables.items.filter(
          (item) => !gone.includes(item.list_id),
        );
      }
      result = matches;
    } else {
      result = [...matches].sort((a, b) => {
        for (const { column, ascending } of this.sorts) {
          if (a[column] === b[column]) continue;
          const order = a[column] < b[column] ? -1 : 1;
          return ascending ? order : -order;
        }
        return 0;
      });
    }

    if (this.max !== null) result = result.slice(0, this.max);
    const copies = result.map((row) => ({ ...row }));
    if (this.action !== 'select' && !this.returning) return { data: null, error: null };
    if (this.mode === 'many') return { data: copies, error: null };
    if (this.mode === 'maybe') return { data: copies[0] ?? null, error: null };
    if (copies.length !== 1) return { data: null, error: { message: 'expected one row' } };
    return { data: copies[0], error: null };
  }
}

export class FakeWorld {
  users: User[] = [];
  tables: Record<string, Row[]> = { lists: [], items: [] };
  currentUserId: string | null = null;
  private counter = 0;

  reset() {
    this.users = [];
    this.tables = { lists: [], items: [] };
    this.currentUserId = null;
    this.counter = 0;
  }

  newId() {
    this.counter += 1;
    return `00000000-0000-4000-8000-${String(this.counter).padStart(12, '0')}`;
  }

  tick() {
    this.counter += 1;
    return new Date(Date.UTC(2026, 0, 1, 0, 0, this.counter)).toISOString();
  }

  idOf(email: string) {
    return this.users.find((u) => u.email === email)!.id;
  }

  signInAs(email: string) {
    this.currentUserId = this.idOf(email);
  }

  client() {
    const world = this;
    const current = () => world.users.find((u) => u.id === world.currentUserId) ?? null;

    return {
      from: (table: string) => new Query(world, table),
      async rpc(name: string, args: { p_list_id: string; p_item_ids: string[] }) {
        if (name !== 'reorder_items') return { data: null, error: { message: `unknown function ${name}` } };
        const mine = world.tables.items.filter(
          (i) => i.list_id === args.p_list_id && i.user_id === world.currentUserId,
        );
        const ids = args.p_item_ids;
        const same =
          ids.length === mine.length &&
          new Set(ids).size === ids.length &&
          ids.every((id) => mine.some((i) => i.id === id));
        if (!same) return { data: null, error: { message: 'order_mismatch' } };
        ids.forEach((id, index) => {
          mine.find((i) => i.id === id)!.position = index + 1;
        });
        return { data: null, error: null };
      },
      auth: {
        async signUp({ email, password }: { email: string; password: string }) {
          if (world.users.some((u) => u.email === email)) {
            return {
              data: { user: null, session: null },
              error: { code: 'user_already_exists', status: 422, message: 'User already registered' },
            };
          }
          const user = { id: world.newId(), email, password };
          world.users.push(user);
          world.currentUserId = user.id;
          return { data: { user: { id: user.id, email }, session: {} }, error: null };
        },
        async signInWithPassword({ email, password }: { email: string; password: string }) {
          const user = world.users.find((u) => u.email === email && u.password === password);
          if (!user) {
            return {
              data: { user: null, session: null },
              error: { code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' },
            };
          }
          world.currentUserId = user.id;
          return { data: { user: { id: user.id, email }, session: {} }, error: null };
        },
        async signOut() {
          world.currentUserId = null;
          return { error: null };
        },
        async getUser() {
          const user = current();
          if (!user) return { data: { user: null }, error: { message: 'Auth session missing!' } };
          return { data: { user: { id: user.id, email: user.email } }, error: null };
        },
      },
    };
  }
}

export const world = new FakeWorld();
