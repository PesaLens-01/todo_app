import { beforeEach, describe, expect, it } from 'vitest';
import { request, world } from '../helpers/api';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as logout } from '@/app/api/auth/logout/route';
import { GET as me } from '@/app/api/auth/me/route';
import { POST as signup } from '@/app/api/auth/signup/route';

const creds = { email: 'judge@example.com', password: 'secret123' };

beforeEach(() => world.reset());

describe('signup', () => {
  it('creates an account and signs the user in', async () => {
    const res = await signup(request('POST', creds));
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ email: creds.email });
    expect((await me()).status).toBe(200);
  });

  it('rejects a duplicate email with 409', async () => {
    await signup(request('POST', creds));
    const res = await signup(request('POST', creds));
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe('email_taken');
  });

  it('names every empty field', async () => {
    const res = await signup(request('POST', {}));
    expect(res.status).toBe(400);
    expect((await res.json()).error.fields).toEqual({
      email: 'Email is required.',
      password: 'Password is required.',
    });
  });

  it('stores nothing when the input is invalid', async () => {
    await signup(request('POST', { email: 'bad', password: 'x' }));
    expect(world.users).toHaveLength(0);
  });
});

describe('login', () => {
  beforeEach(async () => {
    await signup(request('POST', creds));
    await logout();
  });

  it('signs in with the right password', async () => {
    const res = await login(request('POST', creds));
    expect(res.status).toBe(200);
    expect((await me()).status).toBe(200);
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    const wrongPassword = await login(request('POST', { ...creds, password: 'wrongpass1' }));
    const unknownEmail = await login(request('POST', { email: 'who@example.com', password: 'secret123' }));
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(await wrongPassword.json()).toEqual(await unknownEmail.json());
  });

  it('asks for missing fields', async () => {
    const res = await login(request('POST', {}));
    expect(res.status).toBe(400);
  });
});

describe('session', () => {
  it('returns 401 from me and logout when signed out', async () => {
    expect((await me()).status).toBe(401);
    expect((await logout()).status).toBe(401);
  });

  it('ends the session on logout', async () => {
    await signup(request('POST', creds));
    expect((await logout()).status).toBe(204);
    expect((await me()).status).toBe(401);
  });
});
