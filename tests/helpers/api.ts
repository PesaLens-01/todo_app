import { vi } from 'vitest';

const hoisted = vi.hoisted(() => ({ world: null as unknown as { client: () => unknown } | null }));

vi.mock('@/lib/supabase', async () => {
  const mod = await import('./fake-supabase');
  hoisted.world = mod.world;
  return { createSupabaseServerClient: async () => hoisted.world!.client() };
});

export { world } from './fake-supabase';

export function request(method: string, body?: unknown) {
  return new Request('http://localhost/api', {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const withId = (id: string) => ({ params: Promise.resolve({ id }) });
