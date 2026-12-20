'use client';

import { useState } from 'react';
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
      setFieldError('Give the list a name.');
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
    <form onSubmit={handleSubmit} noValidate>
      <div className='flex items-end gap-3'>
        <Input
          placeholder='A new list…'
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldError}
          className='flex-1'
          aria-label='List name'
        />
        <Button type='submit' variant='secondary' loading={submitting} className='mb-px shrink-0'>
          Add list
        </Button>
      </div>
      {error && (
        <p role='alert' className='mt-2 text-sm italic text-accent'>
          {error}
        </p>
      )}
    </form>
  );
};

CreateListForm.displayName = 'CreateListForm';

export default CreateListForm;
