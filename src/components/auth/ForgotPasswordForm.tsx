'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authApi, ApiClientError } from '@/lib/api-client';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import ThemeToggle from '@/components/ui/ThemeToggle';

export const ForgotPasswordForm = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [serverError, setServerError] = useState<string | null>(null);

  // The reset link sends people back here if it was used up or has expired.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error') === 'expired') {
      setServerError('That reset link has expired or was already used. Ask for a new one.');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(undefined);
    setServerError(null);

    if (!email.trim()) {
      setFieldError('Email is required.');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (err) {
      if (err instanceof ApiClientError && err.fields?.email) {
        setFieldError(err.fields.email);
      } else {
        setServerError('Could not send the email. Try again in a moment.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className='mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-12'>
      <ThemeToggle className='absolute right-4 top-4' />
      <h1 className='font-serif text-5xl italic tracking-tight'>
        Reset<span className='text-accent'>.</span>
      </h1>
      <p className='mt-2 font-serif text-lg italic text-ink-soft'>We will email you a link to choose a new password.</p>

      {sent ? (
        <div role='status' className='rise mt-8 rounded-3xl border border-rule bg-card p-6 shadow-lift'>
          <p className='font-serif text-xl'>Check your inbox.</p>
          <p className='mt-2 text-ink-soft'>
            If there is an account for <strong className='text-ink'>{email.trim()}</strong>, a reset link is on its way.
            It can take a minute to arrive.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className='rise mt-8 space-y-5 rounded-3xl border border-rule bg-card p-6 shadow-lift'
        >
          <Input
            label='Email'
            type='email'
            autoComplete='email'
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldError}
          />
          {serverError && (
            <p role='alert' className='rounded-lg bg-accent/10 px-3 py-2 text-sm text-accent'>
              {serverError}
            </p>
          )}
          <Button type='submit' variant='primary' loading={submitting} className='w-full'>
            Send reset link
          </Button>
        </form>
      )}

      <p className='mt-6 text-center text-sm text-ink-soft'>
        <Link href='/login' className='font-medium text-ink underline decoration-accent/50 underline-offset-4 hover:decoration-accent'>
          Back to log in
        </Link>
      </p>
    </div>
  );
};

export default ForgotPasswordForm;
