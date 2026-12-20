'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authApi, ApiClientError } from '@/lib/api-client';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import ThemeToggle from '@/components/ui/ThemeToggle';

const DEMO_MODE = typeof process !== 'undefined' && process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

export interface AuthFormProps {
  mode: 'login' | 'signup';
}

export const AuthForm = ({ mode }: AuthFormProps) => {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const isLogin = mode === 'login';
  const actionLabel = isLogin ? 'Log in' : 'Create account';
  const switchText = isLogin ? 'No account yet?' : 'Already have an account?';
  const switchAction = isLogin ? 'Create one' : 'Log in';
  const switchHref = isLogin ? '/signup' : '/login';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);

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
      router.push('/lists');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fields) setFieldErrors(err.fields);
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
    <div className='mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-12'>
      <ThemeToggle className='absolute right-4 top-4' />
      <h1 className='font-serif text-6xl italic tracking-tight'>
        todo<span className='text-accent'>.</span>
      </h1>
      <p className='mt-2 font-serif text-lg italic text-ink-soft'>
        {isLogin ? 'Log in to see your lists.' : 'Make an account to keep your lists.'}
      </p>

      <form onSubmit={handleSubmit} noValidate className='rise mt-8 space-y-5 rounded-3xl border border-rule bg-card p-6 shadow-lift'>
        <Input
          label='Email'
          type='email'
          autoComplete='email'
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
        />
        <Input
          label='Password'
          type='password'
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
        />

        {isLogin && (
          <p className='-mt-2 text-right text-sm'>
            <Link href='/forgot-password' className='text-ink-soft underline decoration-rule underline-offset-4 hover:text-ink'>
              Forgot password?
            </Link>
          </p>
        )}

        {serverError && (
          <p role='alert' className='rounded-lg bg-accent/10 px-3 py-2 text-sm text-accent'>
            {serverError}
          </p>
        )}

        {DEMO_MODE && isLogin && (
          <p className='text-xs text-ink-faint'>Demo login: demo@obsidian.local / password123</p>
        )}

        <Button type='submit' variant='primary' loading={submitting} className='w-full'>
          {actionLabel}
        </Button>
      </form>

      <p className='mt-6 text-center text-sm text-ink-soft'>
        {switchText}{' '}
        <Link href={switchHref} className='font-medium text-ink underline decoration-accent/50 underline-offset-4 hover:decoration-accent'>
          {switchAction}
        </Link>
      </p>
    </div>
  );
};

export default AuthForm;
