import type { TodoItem, TodoList, User, ApiErrorBody } from './types';

export class ApiClientError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(status: number, message: string, code?: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code ?? 'internal_error';
    this.fields = fields;
  }
}

const DEMO_MODE = typeof process !== 'undefined' && process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

async function parseErrorBody(res: Response): Promise<ApiErrorBody | null> {
  try {
    return (await res.json()) as ApiErrorBody;
  } catch {
    return null;
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  if (!res.ok) {
    const body = await parseErrorBody(res);
    const code = body?.error.code ?? 'internal_error';
    const message = body?.error.message ?? 'Request failed.';
    const fields = body?.error.fields;
    const err = new ApiClientError(res.status, message, code, fields);

    if (res.status === 401 && typeof window !== 'undefined') {
      const { pathname } = window.location;
      if (pathname !== '/login' && pathname !== '/signup') {
        window.location.href = '/login';
      }
    }

    throw err;
  }

  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

// ---------------------------------------------------------------------------
// Demo mode mock store (only active when NEXT_PUBLIC_DEMO_MODE === 'true')
// ---------------------------------------------------------------------------

interface DemoStore {
  user: User | null;
  lists: TodoList[];
  items: TodoItem[];
}

const today = new Date().toISOString().split('T')[0];
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

const DEMO_SEED: DemoStore = {
  user: { id: 'demo-user', email: 'demo@obsidian.local' },
  lists: [
    { id: 'list-1', name: 'Warm-Up Challenge', open_count: 1, created_at: today },
    { id: 'list-2', name: 'Project Alpha', open_count: 1, created_at: today },
    { id: 'list-3', name: 'Daily Groceries', open_count: 2, created_at: today },
    { id: 'list-4', name: 'Personal Errands', open_count: 0, created_at: today },
  ],
  items: [
    { id: 'item-1', list_id: 'list-1', text: 'Read the brief', done: false, due_date: null, created_at: today },
    { id: 'item-2', list_id: 'list-1', text: 'Set up environment', done: true, due_date: null, created_at: today },
    { id: 'item-3', list_id: 'list-2', text: 'Draft proposal', done: false, due_date: today, created_at: today },
    { id: 'item-4', list_id: 'list-3', text: 'Buy milk', done: false, due_date: null, created_at: today },
    { id: 'item-5', list_id: 'list-3', text: 'Buy eggs', done: false, due_date: yesterday, created_at: today },
    { id: 'item-6', list_id: 'list-3', text: 'Buy bread', done: true, due_date: null, created_at: today },
    { id: 'item-7', list_id: 'list-4', text: 'Pick up dry cleaning', done: true, due_date: null, created_at: today },
    { id: 'item-8', list_id: 'list-4', text: 'Call dentist', done: true, due_date: null, created_at: today },
  ],
};

function loadDemoStore(): DemoStore {
  if (typeof window === 'undefined') {
    return JSON.parse(JSON.stringify(DEMO_SEED));
  }
  const raw = localStorage.getItem('demo_store');
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      return JSON.parse(JSON.stringify(DEMO_SEED));
    }
  }
  saveDemoStore(DEMO_SEED);
  return JSON.parse(JSON.stringify(DEMO_SEED));
}

function saveDemoStore(store: DemoStore): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('demo_store', JSON.stringify(store));
  }
}

function recalcOpenCount(store: DemoStore, listId: string): void {
  const list = store.lists.find((l) => l.id === listId);
  if (list) {
    list.open_count = store.items.filter((i) => i.list_id === listId && !i.done).length;
  }
}

// ---------------------------------------------------------------------------
// Demo API implementations
// ---------------------------------------------------------------------------

const demoAuthApi = {
  signup: async (email: string, password: string): Promise<User> => {
    const store = loadDemoStore();
    if (store.user) {
      throw new ApiClientError(409, 'An account with this email already exists.', 'email_taken');
    }
    const user: User = { id: 'demo-user', email };
    store.user = user;
    saveDemoStore(store);
    return user;
  },
  login: async (email: string, password: string): Promise<User> => {
    if (!email.trim() || !password.trim()) {
      throw new ApiClientError(400, 'Email and password are required.', 'validation_error');
    }
    const store = loadDemoStore();
    store.user = { id: 'demo-user', email };
    saveDemoStore(store);
    return store.user;
  },
  logout: async (): Promise<void> => {
    const store = loadDemoStore();
    store.user = null;
    saveDemoStore(store);
  },
  me: async (): Promise<User> => {
    const store = loadDemoStore();
    if (!store.user) {
      throw new ApiClientError(401, 'Unauthorized.', 'unauthenticated');
    }
    return store.user;
  },
  forgotPassword: async (email: string): Promise<void> => {
    if (!email.trim()) {
      throw new ApiClientError(400, 'Email is required.', 'validation_error', { email: 'Email is required.' });
    }
  },
  resetPassword: async (password: string): Promise<void> => {
    if (password.length < 8) {
      throw new ApiClientError(400, 'Some fields are invalid.', 'validation_error', {
        password: 'Password must be at least 8 characters.',
      });
    }
  },
};

const demoListsApi = {
  getAll: async (): Promise<TodoList[]> => {
    const store = loadDemoStore();
    return [...store.lists].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  getOne: async (id: string): Promise<TodoList> => {
    const store = loadDemoStore();
    const list = store.lists.find((l) => l.id === id);
    if (!list) throw new ApiClientError(404, 'List not found.', 'not_found');
    return list;
  },
  create: async (name: string): Promise<TodoList> => {
    const store = loadDemoStore();
    const trimmed = name.trim();
    if (!trimmed) {
      throw new ApiClientError(400, 'List name is required.', 'validation_error', {
        name: 'List name is required.',
      });
    }
    const list: TodoList = {
      id: `list-${Date.now()}`,
      name: trimmed,
      open_count: 0,
      created_at: today,
    };
    store.lists.push(list);
    saveDemoStore(store);
    return list;
  },
  rename: async (id: string, name: string): Promise<TodoList> => {
    const store = loadDemoStore();
    const trimmed = name.trim();
    if (!trimmed) {
      throw new ApiClientError(400, 'List name is required.', 'validation_error', {
        name: 'List name is required.',
      });
    }
    const list = store.lists.find((l) => l.id === id);
    if (!list) throw new ApiClientError(404, 'List not found.', 'not_found');
    list.name = trimmed;
    saveDemoStore(store);
    return list;
  },
  remove: async (id: string): Promise<void> => {
    const store = loadDemoStore();
    store.lists = store.lists.filter((l) => l.id !== id);
    store.items = store.items.filter((i) => i.list_id !== id);
    saveDemoStore(store);
  },
};

const demoItemsApi = {
  getAll: async (listId: string): Promise<TodoItem[]> => {
    const store = loadDemoStore();
    return store.items.filter((i) => i.list_id === listId);
  },
  add: async (listId: string, text: string, due_date?: string | null): Promise<TodoItem> => {
    const store = loadDemoStore();
    const trimmed = text.trim();
    if (!trimmed) {
      throw new ApiClientError(400, 'Item text is required.', 'validation_error', {
        text: 'Item text is required.',
      });
    }
    if (due_date !== undefined && due_date !== null) {
      const d = new Date(due_date);
      if (isNaN(d.getTime())) {
        throw new ApiClientError(400, 'Enter a real date.', 'validation_error', {
          due_date: 'Enter a real date.',
        });
      }
    }
    const item: TodoItem = {
      id: `item-${Date.now()}`,
      list_id: listId,
      text: trimmed,
      done: false,
      due_date: due_date ?? null,
      created_at: today,
    };
    store.items.push(item);
    recalcOpenCount(store, listId);
    saveDemoStore(store);
    return item;
  },
  update: async (
    id: string,
    patch: { text?: string; done?: boolean; due_date?: string | null },
  ): Promise<TodoItem> => {
    const store = loadDemoStore();
    const item = store.items.find((i) => i.id === id);
    if (!item) throw new ApiClientError(404, 'Item not found.', 'not_found');
    if (patch.text !== undefined) item.text = patch.text.trim();
    if (patch.done !== undefined) item.done = patch.done;
    if (patch.due_date !== undefined) item.due_date = patch.due_date;
    recalcOpenCount(store, item.list_id);
    saveDemoStore(store);
    return item;
  },
  remove: async (id: string): Promise<void> => {
    const store = loadDemoStore();
    const item = store.items.find((i) => i.id === id);
    if (!item) throw new ApiClientError(404, 'Item not found.', 'not_found');
    const listId = item.list_id;
    store.items = store.items.filter((i) => i.id !== id);
    recalcOpenCount(store, listId);
    saveDemoStore(store);
  },
  reorder: async (listId: string, itemIds: string[]): Promise<void> => {
    const store = loadDemoStore();
    const itemSet = new Set(store.items.map((i) => i.id));
    for (const itemId of itemIds) {
      if (!itemSet.has(itemId)) {
        throw new ApiClientError(400, 'Invalid item id.', 'validation_error', {
          item_ids: 'Invalid item id.',
        });
      }
    }
    saveDemoStore(store);
  },
  clearCompleted: async (listId: string): Promise<{ deleted: number }> => {
    const store = loadDemoStore();
    const before = store.items.length;
    store.items = store.items.filter((i) => !(i.list_id === listId && i.done));
    const deleted = before - store.items.length;
    recalcOpenCount(store, listId);
    saveDemoStore(store);
    return { deleted };
  },
};

// ---------------------------------------------------------------------------
// Public API exports (real or demo based on env flag)
// ---------------------------------------------------------------------------

export const authApi = DEMO_MODE
  ? demoAuthApi
  : {
      signup: (email: string, password: string) =>
        request<User>('/api/auth/signup', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }),
      login: (email: string, password: string) =>
        request<User>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }),
      logout: () => request('/api/auth/logout', { method: 'POST' }),
      me: () => request<User>('/api/auth/me', { method: 'GET' }),
      forgotPassword: (email: string) =>
        request<void>('/api/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) }),
      resetPassword: (password: string) =>
        request<void>('/api/auth/reset', { method: 'POST', body: JSON.stringify({ password }) }),
    };

export const listsApi = DEMO_MODE
  ? demoListsApi
  : {
      getAll: () => request<TodoList[]>('/api/lists', { method: 'GET' }),
      getOne: (id: string) => request<TodoList>(`/api/lists/${id}`, { method: 'GET' }),
      create: (name: string) =>
        request<TodoList>('/api/lists', {
          method: 'POST',
          body: JSON.stringify({ name }),
        }),
      rename: (id: string, name: string) =>
        request<TodoList>(`/api/lists/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ name }),
        }),
      remove: (id: string) => request(`/api/lists/${id}`, { method: 'DELETE' }),
    };

export const itemsApi = DEMO_MODE
  ? demoItemsApi
  : {
      getAll: (listId: string) =>
        request<TodoItem[]>(`/api/lists/${listId}/items`, { method: 'GET' }),
      add: (listId: string, text: string, due_date?: string | null) =>
        request<TodoItem>(`/api/lists/${listId}/items`, {
          method: 'POST',
          body: JSON.stringify({ text, ...(due_date !== undefined ? { due_date } : {}) }),
        }),
      update: (id: string, patch: { text?: string; done?: boolean; due_date?: string | null }) =>
        request<TodoItem>(`/api/items/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        }),
      remove: (id: string) => request(`/api/items/${id}`, { method: 'DELETE' }),
      reorder: (listId: string, itemIds: string[]) =>
        request(`/api/lists/${listId}/items/order`, {
          method: 'PUT',
          body: JSON.stringify({ item_ids: itemIds }),
        }),
      clearCompleted: (listId: string) =>
        request<{ deleted: number }>(
          `/api/lists/${listId}/items?done=true`,
          { method: 'DELETE' },
        ),
    };
