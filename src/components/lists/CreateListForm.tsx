'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { listsApi, ApiClientError } from '@/lib/api-client';
import type { TodoList } from '@/lib/types';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export interface CreateListFormProps {
  onCreated: (list: TodoList) => void;
}

const CreateListForm = ({ onCreated }: CreateListFormProps) => {
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    setFieldError(undefined);

    const trimmed = name.trim();
    if (!trimmed) {
      setFieldError('List name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const list = await listsApi.create(trimmed);
      setName('');
      onCreated(list);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fields?.name) {
          setFieldError(err.fields.name);
        } else if (err.fields) {
          setError(Object.values(err.fields)[0] ?? err.message);
        } else {
          setError(err.message || 'Failed to create list.');
        }
      } else {
        setError('Failed to create list.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className='flex items-start gap-3 sm:flex-wrap sm:gap-4'>
        <Input
          placeholder='New list name...'
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldError}
          className='flex-1 sm:flex-1 md:flex-2 min-w-[150px]'
          aria-label='List name'
        />
        <Button
          type='submit'
          variant='primary'
          loading={submitting}
          size='sm'
          className='bg-amber-500 hover:bg-amber-400 text-black font-semibold shadow-[0_0_20px_rgba(245,158,11,0.25)]'
        >
          <Plus size={16} className='mr-2' />
          Create List
        </Button>
      </form>

      {error && (
        <div
          role='alert'
          className='mt-2 rounded-md border border-accent-danger bg-accent-danger-dim p-3 text-sm text-accent-danger'
        >
          {error}
        </div>
      )}
    </>
  );
};

CreateListForm.displayName = 'CreateListForm';

export default CreateListForm;
