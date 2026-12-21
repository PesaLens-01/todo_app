type Value = string | number | boolean | null;
type Row = Record<string, Value>;
type Result = { data: Row | Row[] | null; error: { message: string } | null };
type User = { id: string; email: string; password: string };
type AuthError = { code: string; status: number; message: string };

class Query implements PromiseLike<Result> {
  private action: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private payload: Row = {};
  private filters: [string, Value][] = [];
  private sorts: { column: string; ascending: boolean }[] = [];
  private returning = false;
  private max: number | null = null;
  private mode: 'many' | 'one' | 'maybe' = 'many';

  constructor(
    private world: FakeWorld,
    private table: string,
  ) {}

  select() {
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
  eq(column: string, value: Value) {
    this.filters.push([column, value]);
    return this;
  }
  order(column: string, options: { ascending: boolean }) {
    this.sorts.push({ column, ascending: options.ascending });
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

  then<A, B>(
    onFulfilled?: (value: Result) => A | PromiseLike<A>,
    onRejected?: (reason: unknown) => B | PromiseLike<B>,
  ) {
    return Promise.resolve(this.run()).then(onFulfilled, onRejected);
  }

  private run(): Result {
    const rows = this.world.tables[this.table];
    const matches = rows.filter((row) => this.filters.every(([column, value]) => row[column] === value));
    let result: Row[];

    if (this.action === 'insert') {
      const defaults: Row = this.table === 'items' ? { done: false, due_date: null, position: 0 } : {};
      const row: Row = { id: this.world.newId(), created_at: this.world.tick(), ...defaults, ...this.payload };
      rows.push(row);
      result = [row];
    } else if (this.action === 'update') {
      matches.forEach((row) => Object.assign(row, this.payload));
      result = matches;
    } else if (this.action === 'delete') {
      this.world.tables[this.table] = rows.filter((row) => !matches.includes(row));
      if (this.table === 'lists') {
        const gone = matches.map((row) => row.id);
        this.world.tables.items = this.world.tables.items.filter((item) => !gone.includes(item.list_id));
      }
      result = matches;
    } else {
      result = [...matches].sort((a, b) => {
        for (const { column, ascending } of this.sorts) {
          const left = a[column] as string | number | boolean;
          const right = b[column] as string | number | boolean;
          if (left === right) continue;
          const order = left < right ? -1 : 1;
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
  resetRequests: { email: string; redirectTo?: string }[] = [];
  private counter = 0;

  reset() {
    this.users = [];
    this.tables = { lists: [], items: [] };
    this.currentUserId = null;
    this.resetRequests = [];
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
    return this.users.find((user) => user.email === email)!.id;
  }

  signInAs(email: string) {
    this.currentUserId = this.idOf(email);
  }

  client() {
    const failure = (error: AuthError) => ({ data: { user: null, session: null }, error });
    const success = (user: User) => ({
      data: { user: { id: user.id, email: user.email }, session: {} },
      error: null,
    });

    return {
      from: (table: string) => new Query(this, table),

      rpc: async (name: string, args: { p_list_id: string; p_item_ids: string[] }) => {
        if (name !== 'reorder_items') return { data: null, error: { message: `unknown function ${name}` } };
        const mine = this.tables.items.filter(
          (item) => item.list_id === args.p_list_id && item.user_id === this.currentUserId,
        );
        const ids = args.p_item_ids;
        const same =
          ids.length === mine.length &&
          new Set(ids).size === ids.length &&
          ids.every((id) => mine.some((item) => item.id === id));
        if (!same) return { data: null, error: { message: 'order_mismatch' } };
        ids.forEach((id, index) => {
          mine.find((item) => item.id === id)!.position = index + 1;
        });
        return { data: null, error: null };
      },

      auth: {
        signUp: async ({ email, password }: { email: string; password: string }) => {
          if (this.users.some((user) => user.email === email)) {
            return failure({ code: 'user_already_exists', status: 422, message: 'User already registered' });
          }
          const user = { id: this.newId(), email, password };
          this.users.push(user);
          this.currentUserId = user.id;
          return success(user);
        },

        signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
          const user = this.users.find((u) => u.email === email && u.password === password);
          if (!user) {
            return failure({ code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' });
          }
          this.currentUserId = user.id;
          return success(user);
        },

        signOut: async () => {
          this.currentUserId = null;
          return { error: null };
        },

        resetPasswordForEmail: async (email: string, options?: { redirectTo?: string }) => {
          this.resetRequests.push({ email, redirectTo: options?.redirectTo });
          return { data: {}, error: null };
        },

        // Test codes look like "valid-<userId>"; anything else is an expired code.
        exchangeCodeForSession: async (code: string) => {
          const id = code.startsWith('valid-') ? code.slice(6) : null;
          const user = this.users.find((u) => u.id === id);
          if (!user) return failure({ code: 'flow_state_not_found', status: 400, message: 'Invalid code' });
          this.currentUserId = user.id;
          return success(user);
        },

        updateUser: async ({ password }: { password: string }) => {
          const user = this.users.find((u) => u.id === this.currentUserId);
          if (!user) return failure({ code: 'session_not_found', status: 401, message: 'Auth session missing!' });
          if (user.password === password) {
            return failure({ code: 'same_password', status: 422, message: 'New password should be different' });
          }
          user.password = password;
          return success(user);
        },

        getUser: async () => {
          const user = this.users.find((u) => u.id === this.currentUserId);
          if (!user) return { data: { user: null }, error: { message: 'Auth session missing!' } };
          return { data: { user: { id: user.id, email: user.email } }, error: null };
        },
      },
    };
  }
}

export const world = new FakeWorld();
