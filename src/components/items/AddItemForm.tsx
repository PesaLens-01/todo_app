'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { itemsApi } from '@/lib/api-client';
import type { TodoItem } from '@/lib/types';
import { ApiClientError } from '@/lib/api-client';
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
      setFieldError('Item text is required.');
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
    <>
      <form onSubmit={handleSubmit} className='flex gap-2 sm:flex-wrap sm:gap-3 items-end'>
        <Input
          placeholder='Add a new task...'
          value={text}
          onChange={(e) => setText(e.target.value)}
          error={fieldError}
          className='flex-1 sm:flex-1 md:flex-2'
        />
        <input
          type='date'
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className='h-10 rounded-md border border-border-card bg-bg-surface text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent-amber focus:border-transparent disabled:opacity-50 disabled:pointer-events-none min-w-[120px]'
        />
        <Button
          type='submit'
          variant='primary'
          loading={submitting}
          size='sm'
          className='bg-amber-500 hover:bg-amber-400 text-black font-semibold shadow-[0_0_20px_rgba(245,158,11,0.25)]'
        >
          <Plus size={16} className='mr-2' />
          Add Task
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

AddItemForm.displayName = 'AddItemForm';

export default AddItemForm;
