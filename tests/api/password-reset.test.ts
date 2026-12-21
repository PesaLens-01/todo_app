import { beforeEach, describe, expect, it } from 'vitest';
import { request, world } from '../helpers/api';
import { POST as forgot } from '@/app/api/auth/forgot/route';
import { POST as reset } from '@/app/api/auth/reset/route';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as logout } from '@/app/api/auth/logout/route';
import { POST as signup } from '@/app/api/auth/signup/route';
import { GET as callback } from '@/app/auth/callback/route';

const creds = { email: 'judge@example.com', password: 'secret123' };

beforeEach(() => world.reset());

describe('forgot password', () => {
  it('asks Supabase to email a reset link that returns to our callback', async () => {
    await signup(request('POST', creds));
    await logout();
    const res = await forgot(request('POST', { email: creds.email }));
    expect(res.status).toBe(204);
    expect(world.resetRequests).toEqual([
      { email: creds.email, redirectTo: 'http://localhost/auth/callback?next=/reset-password' },
    ]);
  });

  it('answers the same for an email with no account', async () => {
    const res = await forgot(request('POST', { email: 'nobody@example.com' }));
    expect(res.status).toBe(204);
  });

  it('rejects a missing or malformed email', async () => {
    const empty = await forgot(request('POST', {}));
    expect(empty.status).toBe(400);
    expect((await empty.json()).error.fields).toEqual({ email: 'Email is required.' });

    const bad = await forgot(request('POST', { email: 'not-an-email' }));
    expect(bad.status).toBe(400);
  });
});

describe('reset password', () => {
  it('needs a signed-in session', async () => {
    const res = await reset(request('POST', { password: 'newpass123' }));
    expect(res.status).toBe(401);
  });

  it('changes the password so only the new one works', async () => {
    await signup(request('POST', creds));
    const res = await reset(request('POST', { password: 'newpass123' }));
    expect(res.status).toBe(204);
    await logout();

    expect((await login(request('POST', creds))).status).toBe(401);
    expect((await login(request('POST', { ...creds, password: 'newpass123' }))).status).toBe(200);
  });

  it('rejects a password that is too short', async () => {
    await signup(request('POST', creds));
    const res = await reset(request('POST', { password: 'short' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.fields.password).toMatch(/at least 8/);
  });

  it('rejects reusing the current password', async () => {
    await signup(request('POST', creds));
    const res = await reset(request('POST', { password: creds.password }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.fields.password).toMatch(/not used before/);
  });
});

describe('reset link callback', () => {
  it('signs the person in and sends them to the reset page', async () => {
    await signup(request('POST', creds));
    const id = world.users[0].id;
    await logout();

    const res = await callback(new Request(`http://localhost/auth/callback?code=valid-${id}&next=/reset-password`));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost/reset-password');
  });

  it('sends an expired link back to the forgot page', async () => {
    const res = await callback(new Request('http://localhost/auth/callback?code=old&next=/reset-password'));
    expect(res.headers.get('location')).toBe('http://localhost/forgot-password?error=expired');
  });

  it('never redirects to an address outside the app', async () => {
    await signup(request('POST', creds));
    const id = world.users[0].id;
    const res = await callback(new Request(`http://localhost/auth/callback?code=valid-${id}&next=https://evil.example`));
    expect(res.headers.get('location')).toBe('http://localhost/lists');
  });
});
