import { notFound, validationError } from './errors';

export const LIMITS = {
  passwordMin: 8,
  passwordMax: 72,
  listNameMax: 100,
  itemTextMax: 500,
} as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Body = Record<string, unknown>;
type Fields = Record<string, string>;

export async function readJson(req: Request): Promise<Body> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw validationError({ body: 'Request body must be valid JSON.' });
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw validationError({ body: 'Request body must be a JSON object.' });
  }
  return body as Body;
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

export function parseId(id: string): string {
  if (!isUuid(id)) throw notFound();
  return id;
}

function checkEmail(body: Body, fields: Fields): string {
  const raw = body.email;
  if (typeof raw !== 'string' || raw.trim() === '') {
    fields.email = 'Email is required.';
    return '';
  }
  const email = raw.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) fields.email = 'Enter a valid email address.';
  return email;
}

function checkText(body: Body, key: string, label: string, max: number, fields: Fields) {
  const raw = body[key];
  if (typeof raw !== 'string' || raw.trim() === '') {
    fields[key] = `${label} is required.`;
    return '';
  }
  const value = raw.trim();
  if (value.length > max) fields[key] = `${label} must be at most ${max} characters.`;
  return value;
}

function isRealDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

function checkDueDate(value: unknown, fields: Fields): string | null {
  if (value === null) return null;
  if (typeof value === 'string' && isRealDate(value)) return value;
  fields.due_date = 'Due date must be a real date like 2026-12-31.';
  return null;
}

function throwIfInvalid(fields: Fields) {
  if (Object.keys(fields).length > 0) throw validationError(fields);
}

export function validateSignup(body: Body) {
  const fields: Fields = {};
  const email = checkEmail(body, fields);
  const password = body.password;
  if (typeof password !== 'string' || password === '') {
    fields.password = 'Password is required.';
  } else if (password.length < LIMITS.passwordMin) {
    fields.password = `Password must be at least ${LIMITS.passwordMin} characters.`;
  } else if (password.length > LIMITS.passwordMax) {
    fields.password = `Password must be at most ${LIMITS.passwordMax} characters.`;
  }
  throwIfInvalid(fields);
  return { email, password: password as string };
}

export function validateForgotPassword(body: Body) {
  const fields: Fields = {};
  const email = checkEmail(body, fields);
  throwIfInvalid(fields);
  return { email };
}

export function validateNewPassword(body: Body) {
  const fields: Fields = {};
  const password = body.password;
  if (typeof password !== 'string' || password === '') {
    fields.password = 'Password is required.';
  } else if (password.length < LIMITS.passwordMin) {
    fields.password = `Password must be at least ${LIMITS.passwordMin} characters.`;
  } else if (password.length > LIMITS.passwordMax) {
    fields.password = `Password must be at most ${LIMITS.passwordMax} characters.`;
  }
  throwIfInvalid(fields);
  return { password: password as string };
}

export function validateLogin(body: Body) {
  const fields: Fields = {};
  const email = checkEmail(body, fields);
  const password = body.password;
  if (typeof password !== 'string' || password === '') {
    fields.password = 'Password is required.';
  }
  throwIfInvalid(fields);
  return { email, password: password as string };
}

export function validateListInput(body: Body) {
  const fields: Fields = {};
  const name = checkText(body, 'name', 'List name', LIMITS.listNameMax, fields);
  throwIfInvalid(fields);
  return { name };
}

export function validateItemInput(body: Body) {
  const fields: Fields = {};
  const text = checkText(body, 'text', 'Item text', LIMITS.itemTextMax, fields);
  const due_date = 'due_date' in body ? checkDueDate(body.due_date, fields) : null;
  throwIfInvalid(fields);
  return { text, due_date };
}

export function validateItemUpdate(body: Body) {
  const fields: Fields = {};
  const update: { text?: string; done?: boolean; due_date?: string | null } = {};

  if ('text' in body) {
    update.text = checkText(body, 'text', 'Item text', LIMITS.itemTextMax, fields);
  }
  if ('done' in body) {
    if (typeof body.done === 'boolean') update.done = body.done;
    else fields.done = 'Done must be true or false.';
  }
  if ('due_date' in body) update.due_date = checkDueDate(body.due_date, fields);
  if (!('text' in body) && !('done' in body) && !('due_date' in body)) {
    fields.body = 'Send text, done, due_date, or a mix of them.';
  }
  throwIfInvalid(fields);
  return update;
}

export function validateOrder(body: Body) {
  const ids = body.item_ids;
  if (!Array.isArray(ids) || !ids.every(isUuid)) {
    throw validationError({ item_ids: 'item_ids must be a list of item ids.' });
  }
  const itemIds = ids.map((id) => id.toLowerCase());
  if (new Set(itemIds).size !== itemIds.length) {
    throw validationError({ item_ids: 'Each item id may appear only once.' });
  }
  return { item_ids: itemIds };
}
