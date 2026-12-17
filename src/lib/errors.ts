import { unstable_rethrow } from 'next/navigation';

export type ErrorCode =
  | 'validation_error'
  | 'unauthorized'
  | 'invalid_credentials'
  | 'email_taken'
  | 'not_found'
  | 'internal_error';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly fields?: Record<string, string>;

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const validationError = (fields: Record<string, string>) =>
  new ApiError(400, 'validation_error', 'Some fields are invalid.', fields);

export const unauthorized = () =>
  new ApiError(401, 'unauthorized', 'Please sign in.');

export const invalidCredentials = () =>
  new ApiError(401, 'invalid_credentials', 'Email or password is incorrect.');

export const emailTaken = () =>
  new ApiError(409, 'email_taken', 'An account with this email already exists.');

export const notFound = () => new ApiError(404, 'not_found', 'Not found.');

export function errorResponse(err: unknown): Response {
  if (err instanceof ApiError) {
    const error: Record<string, unknown> = { code: err.code, message: err.message };
    if (err.fields) error.fields = err.fields;
    return Response.json({ error }, { status: err.status });
  }
  unstable_rethrow(err);
  console.error(err);
  return Response.json(
    { error: { code: 'internal_error', message: 'Something went wrong.' } },
    { status: 500 },
  );
}

export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      return errorResponse(err);
    }
  };
}
