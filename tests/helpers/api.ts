import { vi } from 'vitest';
import { world } from './fake-supabase';

vi.mock('@/lib/supabase', async () => {
  const { world } = await import('./fake-supabase');
  return { createSupabaseServerClient: async () => world.client() };
});

export { world };

export function request(method: string, body?: unknown) {
  return new Request('http://localhost/api', {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const withId = (id: string) => ({ params: Promise.resolve({ id }) });
