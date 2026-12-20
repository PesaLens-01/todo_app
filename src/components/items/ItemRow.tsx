'use client';

import { useState } from 'react';
import { itemsApi, ApiClientError } from '@/lib/api-client';
import type { TodoItem } from '@/lib/types';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export interface ItemRowProps {
  item: TodoItem;
  /** Position in the list, shown as the sense number. Starts at 1. */
  number: number;
  onUpdated: (item: TodoItem) => void;
  onDeleted: (itemId: string) => void;
  /** Show the drag handle. */
  draggable?: boolean;
  isDragging?: boolean;
  /** True while another card is being dragged over this one. */
  isOver?: boolean;
  onHandlePointerDown?: (e: React.PointerEvent) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

function formatDue(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// One item, set like a numbered sense in a dictionary entry.
const ItemRow = ({
  item,
  number,
  onUpdated,
  onDeleted,
  draggable = false,
  isDragging = false,
  isOver = false,
  onHandlePointerDown,
  canMoveUp = false,
  canMoveDown = false,
  onMoveUp,
  onMoveDown,
}: ItemRowProps) => {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(item.text);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const today = new Date().toLocaleDateString('en-CA');
  const isOverdue = !!item.due_date && item.due_date < today && !item.done;

  const fail = (err: unknown, fallback: string) =>
    setError(err instanceof ApiClientError ? err.message : fallback);

  const handleToggleDone = async () => {
    setError(undefined);
    setSubmitting(true);
    try {
      onUpdated(await itemsApi.update(item.id, { done: !item.done }));
    } catch (err) {
      fail(err, 'Failed to update item.');
    } finally {
      setSubmitting(false);
    }
  };

  const stopEditing = () => {
    setEditing(false);
    setEditText(item.text);
    setError(undefined);
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);

    const trimmed = editText.trim();
    if (!trimmed) {
      setError('Item text is required.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await itemsApi.update(item.id, { text: trimmed });
      setEditing(false);
      onUpdated(updated);
    } catch (err) {
      fail(err, 'Failed to update item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setError(undefined);
    setSubmitting(true);
    try {
      await itemsApi.remove(item.id);
      onDeleted(item.id);
    } catch (err) {
      fail(err, 'Failed to delete item.');
      setSubmitting(false);
    }
  };

  return (
    <li
      className={`rise flex gap-3 rounded-2xl border px-4 py-3 transition ${
        item.done ? 'border-transparent bg-transparent' : 'border-rule bg-card shadow-card'
      } ${isDragging ? 'relative z-10 scale-[1.02] opacity-90 shadow-lift' : ''} ${
        isOver ? 'ring-2 ring-accent' : ''
      }`}
      data-item-id={item.id}
    >
      <span aria-hidden='true' className='w-6 shrink-0 pt-px text-right font-serif text-lg italic text-ink-faint'>
        {number}.
      </span>

      <div className='min-w-0 flex-1'>
        {editing ? (
          <form onSubmit={handleEditSave} noValidate>
            <Input
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') stopEditing();
              }}
              autoFocus
              aria-label='Item text'
            />
            <div className='mt-1 flex gap-2'>
              <Button type='submit' variant='ghost' size='sm' loading={submitting}>
                Save
              </Button>
              <Button type='button' variant='ghost' size='sm' onClick={stopEditing}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <>
            <div className='flex items-start gap-3'>
              <button
                type='button'
                onClick={handleToggleDone}
                disabled={submitting}
                role='checkbox'
                aria-checked={item.done}
                aria-label={item.done ? `Mark “${item.text}” as not done` : `Mark “${item.text}” as done`}
                className='-m-2.5 flex h-11 w-11 shrink-0 items-center justify-center'
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-lg border transition ${
                    item.done ? 'pop border-accent bg-accent text-card' : 'border-ink-faint bg-card hover:border-ink'
                  }`}
                >
                  {item.done && (
                    <svg viewBox='0 0 12 12' className='h-3.5 w-3.5' fill='none' stroke='currentColor' strokeWidth='2'>
                      <path d='M2 6.5l2.5 2.5L10 3.5' />
                    </svg>
                  )}
                </span>
              </button>
              <p
                className={`min-w-0 flex-1 break-words pt-px text-lg leading-snug ${
                  item.done ? 'text-ink-faint line-through decoration-ink-faint' : ''
                }`}
              >
                {item.text}
              </p>
              {draggable && (
                // Touch-friendly drag handle. Keyboard users reorder with the arrow buttons below.
                <button
                  type='button'
                  tabIndex={-1}
                  aria-hidden='true'
                  onPointerDown={onHandlePointerDown}
                  className='-my-2 -mr-3 flex h-11 w-11 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-lg text-ink-faint hover:bg-paper-sunk hover:text-ink active:cursor-grabbing'
                >
                  <svg viewBox='0 0 24 24' className='h-5 w-5' fill='currentColor' aria-hidden='true'>
                    <circle cx='9' cy='6' r='1.6' />
                    <circle cx='15' cy='6' r='1.6' />
                    <circle cx='9' cy='12' r='1.6' />
                    <circle cx='15' cy='12' r='1.6' />
                    <circle cx='9' cy='18' r='1.6' />
                    <circle cx='15' cy='18' r='1.6' />
                  </svg>
                </button>
              )}
            </div>

            <div className='-ml-2 mt-1 flex flex-wrap items-center gap-x-1 pl-10 text-sm'>
              {item.due_date && (
                <span className={`mr-2 rounded-full px-2.5 py-0.5 font-serif italic ${
                    isOverdue ? 'bg-accent/10 text-accent' : 'bg-paper-sunk text-ink-soft'
                  }`}>
                  {isOverdue ? 'overdue, ' : 'due '}
                  {formatDue(item.due_date)}
                </span>
              )}
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={() => setEditing(true)}
                aria-label={`Edit “${item.text}”`}
              >
                Edit
              </Button>
              <Button
                type='button'
                variant='danger'
                size='sm'
                onClick={handleDelete}
                disabled={submitting}
                aria-label={`Delete “${item.text}”`}
              >
                Delete
              </Button>
              {draggable && (
                <>
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    disabled={!canMoveUp}
                    onClick={onMoveUp}
                    aria-label={`Move “${item.text}” up`}
                  >
                    ↑
                  </Button>
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    disabled={!canMoveDown}
                    onClick={onMoveDown}
                    aria-label={`Move “${item.text}” down`}
                  >
                    ↓
                  </Button>
                </>
              )}
            </div>
          </>
        )}

        {error && (
          <p role='alert' className='mt-2 text-sm italic text-accent'>
            {error}
          </p>
        )}
      </div>
    </li>
  );
};

ItemRow.displayName = 'ItemRow';

export default ItemRow;
