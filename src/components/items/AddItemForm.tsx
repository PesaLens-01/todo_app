'use client';

import { useState } from 'react';
import { itemsApi, ApiClientError } from '@/lib/api-client';
import type { TodoItem } from '@/lib/types';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export interface AddItemFormProps {
  listId: string;
  onAdded: (item: TodoItem) => void;
}

const AddItemForm = ({ listId, onAdded }: AddItemFormProps) => {
  const [text, setText] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    setFieldError(undefined);

    const trimmed = text.trim();
    if (!trimmed) {
      setFieldError('Write something to add.');
      return;
    }

    setSubmitting(true);
    try {
      const item = await itemsApi.add(listId, trimmed, dueDate || undefined);
      setText('');
      setDueDate('');
      onAdded(item);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fields?.text) {
          setFieldError(err.fields.text);
        } else if (err.fields?.due_date) {
          setFieldError(err.fields.due_date);
        } else {
          setError(err.message || 'Failed to add item.');
        }
      } else {
        setError('Failed to add item.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className='space-y-3'>
      <Input
        placeholder='Add an item…'
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={fieldError}
        aria-label='New item'
      />
      <div className='flex items-center gap-3'>
        <label className='flex items-center gap-2 text-sm text-ink-soft'>
          <span className='font-serif italic'>due</span>
          <input
            type='date'
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className='min-h-11 rounded-xl border border-rule bg-card px-3 text-sm shadow-card focus:border-ink focus:outline-none focus:ring-4 focus:ring-ink/10'
            aria-label='Due date (optional)'
          />
        </label>
        <Button type='submit' variant='secondary' loading={submitting} className='ml-auto'>
          Add item
        </Button>
      </div>
      {error && (
        <p role='alert' className='text-sm italic text-accent'>
          {error}
        </p>
      )}
    </form>
  );
};

AddItemForm.displayName = 'AddItemForm';

export default AddItemForm;
