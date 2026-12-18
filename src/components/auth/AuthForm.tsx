'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authApi, ApiClientError } from '@/lib/api-client';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

const DEMO_MODE = typeof process !== 'undefined' && process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

export interface AuthFormProps {
  mode: 'login' | 'signup';
}

export const AuthForm = ({ mode }: AuthFormProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const isLogin = mode === 'login';
  const actionLabel = isLogin ? 'Sign In' : 'Create Account';
  const switchText = isLogin ? 'New here?' : 'Already have an account?';
  const switchAction = isLogin ? 'Create an account' : 'Sign in';
  const switchHref = isLogin ? '/signup' : '/login';

  const clearErrors = () => {
    setFieldErrors({});
    setServerError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    if (!email.trim() || !password.trim()) {
      const fields: Record<string, string> = {};
      if (!email.trim()) fields.email = 'Email is required.';
      if (!password.trim()) fields.password = 'Password is required.';
      setFieldErrors(fields);
      return;
    }

    setSubmitting(true);
    try {
      if (isLogin) {
        await authApi.login(email, password);
      } else {
        await authApi.signup(email, password);
      }
      await router.push('/lists');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fields) {
          setFieldErrors(err.fields);
        }
        if (err.status === 401) {
          setServerError('Email or password is incorrect.');
        } else if (err.status === 409) {
          setServerError('An account with this email already exists.');
        } else {
          setServerError(err.message || 'Something went wrong.');
        }
      } else {
        setServerError('Something went wrong.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className='flex min-h-screen items-center justify-center bg-bg-void px-4 sm:px-6 lg:px-8 py-4 sm:pb-16'>
      <div className='max-w-md w-full space-y-8'>
        <div className='text-center'>
          <h1 className='text-2xl font-bold tracking-tight text-text-primary'>
            Obsidian Todo
          </h1>
          <p className='mt-1 text-sm text-text-secondary'>
            {isLogin ? 'Sign in to your task control.' : 'Create an account to manage your lists.'}
          </p>
        </div>

        <div className='mt-8 rounded-lg border border-border-card bg-bg-surface p-6 shadow-lg'>
          <form onSubmit={handleSubmit} className='space-y-4'>
            <Input
              label='Email'
              type='email'
              autoComplete={isLogin ? 'email' : 'new-email'}
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              required
            />
            <Input
              label='Password'
              type='password'
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              required
            />

            {serverError && (
              <div
                role='alert'
                className='rounded-md border border-accent-danger bg-accent-danger-dim p-3 text-sm text-accent-danger'
              >
                {serverError}
              </div>
            )}

            {DEMO_MODE && isLogin && (
              <p className='text-xs text-text-muted'>
                Demo credentials: <span className='font-mono text-text-secondary'>demo@obsidian.local</span> / <span className='font-mono text-text-secondary'>password123</span>
              </p>
            )}

            <Button type='submit' variant='primary' loading={submitting} className='w-full'>
              {actionLabel}
            </Button>
          </form>

          <p className='text-center text-sm text-text-secondary'>
            {switchText} <a href={switchHref} className='font-medium text-accent-amber hover:text-accent-amber-hover transition-colors'>
              {switchAction}
            </a>
          </p>
        </div>

        <p className='text-center text-xs text-text-muted'>
          Powered by Obsidian Void design tokens.
        </p>
      </div>
    </div>
  );
};

export default AuthForm;
