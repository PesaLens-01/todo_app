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
  /** Inline style from the drag hook: follows the pointer or slides to make room. */
  dragStyle?: React.CSSProperties;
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
  dragStyle,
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
      data-item-id={item.id}
      style={dragStyle}
      className={`rise flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${
        item.done ? 'border-transparent bg-transparent' : 'border-rule bg-card shadow-card'
      } ${isDragging ? 'shadow-lift' : ''}`}
    >
      <span className='sr-only'>Item {number}.</span>

      <button
        type='button'
        onClick={handleToggleDone}
        disabled={submitting}
        role='checkbox'
        aria-checked={item.done}
        aria-label={item.done ? `Mark “${item.text}” as not done` : `Mark “${item.text}” as done`}
        className='-m-2.5 mt-[-0.4rem] flex h-11 w-11 shrink-0 items-center justify-center'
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
            <p
              className={`break-words text-lg leading-snug ${
                item.done ? 'text-ink-faint line-through decoration-ink-faint' : ''
              }`}
            >
              {item.text}
            </p>

            {item.due_date && (
              <p className='mt-1.5'>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 font-serif text-sm italic ${
                    isOverdue ? 'bg-accent/10 text-accent' : 'bg-paper-sunk text-ink-soft'
                  }`}
                >
                  {isOverdue ? 'overdue, ' : 'due '}
                  {formatDue(item.due_date)}
                </span>
              </p>
            )}

            <div className='-ml-2.5 mt-1 flex flex-wrap items-center gap-x-1 text-sm'>
              <Button
                type='button'
                variant='ghost'
                size='xs'
                onClick={() => setEditing(true)}
                aria-label={`Edit “${item.text}”`}
              >
                Edit
              </Button>
              <Button
                type='button'
                variant='danger'
                size='xs'
                onClick={handleDelete}
                disabled={submitting}
                aria-label={`Delete “${item.text}”`}
              >
                Delete
              </Button>
              {draggable && (
                <>
                  {/* Arrow buttons are for keyboard and screen-reader users. They show when focused. */}
                  <Button
                    type='button'
                    variant='ghost'
                    size='xs'
                    className='sr-only focus:not-sr-only'
                    disabled={!canMoveUp}
                    onClick={onMoveUp}
                    aria-label={`Move “${item.text}” up`}
                  >
                    ↑ Up
                  </Button>
                  <Button
                    type='button'
                    variant='ghost'
                    size='xs'
                    className='sr-only focus:not-sr-only'
                    disabled={!canMoveDown}
                    onClick={onMoveDown}
                    aria-label={`Move “${item.text}” down`}
                  >
                    ↓ Down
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

      {draggable && !editing && (
        // Touch-friendly drag handle: press, hold and drag.
        <button
          type='button'
          tabIndex={-1}
          aria-hidden='true'
          onPointerDown={onHandlePointerDown}
          className='-mr-2 -mt-2 flex h-11 w-11 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-xl text-ink-faint hover:bg-paper-sunk hover:text-ink active:cursor-grabbing'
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
    </li>
  );
};

ItemRow.displayName = 'ItemRow';

export default ItemRow;
