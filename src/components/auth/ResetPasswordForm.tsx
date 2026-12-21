'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, ApiClientError } from '@/lib/api-client';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import ThemeToggle from '@/components/ui/ThemeToggle';

export const ResetPasswordForm = () => {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);

    if (!password) {
      setFieldErrors({ password: 'Password is required.' });
      return;
    }
    if (password !== confirm) {
      setFieldErrors({ confirm: 'The two passwords do not match.' });
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword(password);
      router.push('/lists');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.fields) {
        setFieldErrors(err.fields);
      } else {
        setServerError('Could not change the password. Ask for a new reset link and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className='mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-12'>
      <ThemeToggle className='absolute right-4 top-4' />
      <h1 className='font-serif text-5xl italic tracking-tight'>
        New password<span className='text-accent'>.</span>
      </h1>
      <p className='mt-2 font-serif text-lg italic text-ink-soft'>Choose one you have not used before.</p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className='rise mt-8 space-y-5 rounded-3xl border border-rule bg-card p-6 shadow-lift'
      >
        <Input
          label='New password'
          type='password'
          autoComplete='new-password'
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
        />
        <Input
          label='Confirm password'
          type='password'
          autoComplete='new-password'
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={fieldErrors.confirm}
        />
        {serverError && (
          <p role='alert' className='rounded-lg bg-accent/10 px-3 py-2 text-sm text-accent'>
            {serverError}
          </p>
        )}
        <Button type='submit' variant='primary' loading={submitting} className='w-full'>
          Save new password
        </Button>
      </form>
    </div>
  );
};

export default ResetPasswordForm;
