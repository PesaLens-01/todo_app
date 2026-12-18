import { describe, expect, it } from 'vitest';
import { ApiError, errorResponse } from '@/lib/errors';
import {
  parseId,
  readJson,
  validateItemInput,
  validateItemUpdate,
  validateListInput,
  validateLogin,
  validateOrder,
  validateSignup,
} from '@/lib/validation';

function fieldsOf(fn: () => unknown) {
  try {
    fn();
  } catch (err) {
    const e = err as ApiError;
    expect(e.status).toBe(400);
    expect(e.code).toBe('validation_error');
    return e.fields ?? {};
  }
  throw new Error('expected a validation error');
}

describe('validateSignup', () => {
  it('trims and lowercases the email', () => {
    expect(validateSignup({ email: '  Judge@Example.COM ', password: 'secret123' })).toEqual({
      email: 'judge@example.com',
      password: 'secret123',
    });
  });

  it('reports every empty field at once', () => {
    expect(fieldsOf(() => validateSignup({}))).toEqual({
      email: 'Email is required.',
      password: 'Password is required.',
    });
  });

  it('rejects a malformed email', () => {
    const fields = fieldsOf(() => validateSignup({ email: 'nope', password: 'secret123' }));
    expect(fields).toEqual({ email: 'Enter a valid email address.' });
  });

  it('rejects short and overlong passwords', () => {
    const short = fieldsOf(() => validateSignup({ email: 'a@b.co', password: 'short' }));
    const long = fieldsOf(() => validateSignup({ email: 'a@b.co', password: 'x'.repeat(73) }));
    expect(short.password).toMatch(/at least 8/);
    expect(long.password).toMatch(/at most 72/);
  });

  it('rejects values that are not strings', () => {
    const fields = fieldsOf(() => validateSignup({ email: 42, password: ['x'] }));
    expect(fields.email).toBe('Email is required.');
    expect(fields.password).toBe('Password is required.');
  });
});

describe('validateLogin', () => {
  it('does not enforce password length', () => {
    expect(validateLogin({ email: 'a@b.co', password: 'abc' }).password).toBe('abc');
  });

  it('requires both fields', () => {
    expect(fieldsOf(() => validateLogin({ email: '', password: '' }))).toEqual({
      email: 'Email is required.',
      password: 'Password is required.',
    });
  });
});

describe('list and item input', () => {
  it('trims list names and rejects empty or overlong ones', () => {
    expect(validateListInput({ name: '  Groceries ' })).toEqual({ name: 'Groceries' });
    expect(fieldsOf(() => validateListInput({ name: '   ' })).name).toBe('List name is required.');
    expect(fieldsOf(() => validateListInput({ name: 'x'.repeat(101) })).name).toMatch(/at most 100/);
  });

  it('accepts item text up to 500 characters and rejects the rest', () => {
    expect(validateItemInput({ text: 'x'.repeat(500) }).text).toHaveLength(500);
    expect(fieldsOf(() => validateItemInput({})).text).toBe('Item text is required.');
    expect(fieldsOf(() => validateItemInput({ text: 'x'.repeat(501) })).text).toMatch(/at most 500/);
  });
});

describe('validateItemUpdate', () => {
  it('accepts text, done, or both', () => {
    expect(validateItemUpdate({ text: ' Buy milk ' })).toEqual({ text: 'Buy milk' });
    expect(validateItemUpdate({ done: true })).toEqual({ done: true });
    expect(validateItemUpdate({ text: 'Buy milk', done: false })).toEqual({
      text: 'Buy milk',
      done: false,
    });
  });

  it('needs at least one field', () => {
    expect(fieldsOf(() => validateItemUpdate({})).body).toMatch(/text, done, due_date/);
  });

  it('rejects a done value that is not a boolean', () => {
    expect(fieldsOf(() => validateItemUpdate({ done: 'yes' })).done).toMatch(/true or false/);
  });

  it('rejects empty text', () => {
    expect(fieldsOf(() => validateItemUpdate({ text: '  ' })).text).toBe('Item text is required.');
  });
});

describe('parseId', () => {
  it('passes a valid uuid through', () => {
    const id = '123e4567-e89b-42d3-a456-426614174000';
    expect(parseId(id)).toBe(id);
  });

  it('turns a malformed id into a 404', () => {
    expect(() => parseId('../../etc/passwd')).toThrowError(
      expect.objectContaining({ status: 404, code: 'not_found' }),
    );
  });
});

describe('readJson', () => {
  const post = (body: string) => new Request('http://localhost/x', { method: 'POST', body });

  it('parses a JSON object', async () => {
    expect(await readJson(post('{"a":1}'))).toEqual({ a: 1 });
  });

  it('turns broken JSON and non-objects into 400s', async () => {
    await expect(readJson(post('{oops'))).rejects.toMatchObject({ status: 400 });
    await expect(readJson(post('[1,2]'))).rejects.toMatchObject({ status: 400 });
    await expect(readJson(post('null'))).rejects.toMatchObject({ status: 400 });
  });
});

describe('errorResponse', () => {
  it('uses the documented shape', async () => {
    const res = errorResponse(new ApiError(400, 'validation_error', 'Bad.', { email: 'x' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: 'validation_error', message: 'Bad.', fields: { email: 'x' } },
    });
  });

  it('hides the details of unexpected errors', async () => {
    const log = console.error;
    console.error = () => {};
    const res = errorResponse(new Error('db password is hunter2'));
    console.error = log;
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('hunter2');
  });
});

describe('due dates', () => {
  it('accepts a real date and treats a missing one as null', () => {
    expect(validateItemInput({ text: 'a', due_date: '2026-12-31' }).due_date).toBe('2026-12-31');
    expect(validateItemInput({ text: 'a' }).due_date).toBeNull();
    expect(validateItemInput({ text: 'a', due_date: null }).due_date).toBeNull();
  });

  it('rejects impossible dates and other formats', () => {
    for (const bad of ['2026-02-30', '2026-13-01', '31/12/2026', 'tomorrow', 20261231, '']) {
      const fields = fieldsOf(() => validateItemInput({ text: 'a', due_date: bad }));
      expect(fields.due_date).toMatch(/real date/);
    }
  });

  it('lets an update clear the date with null', () => {
    expect(validateItemUpdate({ due_date: null })).toEqual({ due_date: null });
    expect(validateItemUpdate({ due_date: '2026-01-05' })).toEqual({ due_date: '2026-01-05' });
  });
});

describe('validateOrder', () => {
  const a = '123e4567-e89b-42d3-a456-426614174000';
  const b = '123e4567-e89b-42d3-a456-426614174001';

  it('accepts a list of ids, including an empty one', () => {
    expect(validateOrder({ item_ids: [a, b] }).item_ids).toEqual([a, b]);
    expect(validateOrder({ item_ids: [] }).item_ids).toEqual([]);
  });

  it('rejects non-lists, bad ids and duplicates', () => {
    expect(fieldsOf(() => validateOrder({})).item_ids).toMatch(/list of item ids/);
    expect(fieldsOf(() => validateOrder({ item_ids: [a, 'x'] })).item_ids).toMatch(/list of item ids/);
    expect(fieldsOf(() => validateOrder({ item_ids: [a, a.toUpperCase()] })).item_ids).toMatch(/only once/);
  });
});
