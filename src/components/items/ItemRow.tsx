'use client';

import { useState } from 'react';
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { itemsApi } from '@/lib/api-client';
import type { TodoItem } from '@/lib/types';
import { ApiClientError } from '@/lib/api-client';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export interface ItemRowProps {
  item: TodoItem;
  onUpdated: (item: TodoItem) => void;
  onDeleted: (itemId: string) => void;
  draggable?: boolean;
  isDragging?: boolean;
  onDragStart?: () => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: () => void;
  onDragEnd?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

const ItemRow = ({
  item,
  onUpdated,
  onDeleted,
  draggable = false,
  isDragging = false,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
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

  const handleToggleDone = async () => {
    setError(undefined);
    setSubmitting(true);
    try {
      const updated = await itemsApi.update(item.id, { done: !item.done });
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update item.');
    } finally {
      setSubmitting(false);
    }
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
      setError(err instanceof ApiClientError ? err.message : 'Failed to update item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setEditing(false);
      setEditText(item.text);
      setError(undefined);
    }
  };

  const handleDelete = async () => {
    setError(undefined);
    setSubmitting(true);
    try {
      await itemsApi.remove(item.id);
      onDeleted(item.id);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDragStart = () => {
    onDragStart?.();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    onDragOver?.(e);
  };

  const handleDrop = () => {
    onDrop?.();
  };

  const handleDragEnd = () => {
    onDragEnd?.();
  };

  const handleMoveUp = () => {
    onMoveUp?.();
  };

  const handleMoveDown = () => {
    onMoveDown?.();
  };

  const dueDateBadge = item.due_date ? (
    <span
      className={`inline-flex items-center justify-center min-w-[20px] h-5 rounded-full px-1.5 text-[10px] font-medium ${
        isOverdue
          ? 'bg-accent-danger-dim text-accent-danger border border-accent-danger/30'
          : 'bg-accent-emerald-dim text-accent-emerald border border-accent-emerald/30'
      }`}
    >
      {item.due_date}
    </span>
  ) : null;

  return (
    <article
      className={`rounded-lg border border-border-card bg-bg-surface p-4 transition-colors group cursor-pointer ${isDragging ? 'opacity-50' : ''}`}
      draggable={draggable}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onDragEnd={handleDragEnd}
      style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
    >
      <div className='flex items-start gap-3'>
        {draggable && (
          <button
            type='button'
            className='w-10 h-10 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center cursor-grab active:cursor-grabbing transition-colors'
            aria-label='Drag handle'
          >
            <GripVertical size={16} />
          </button>
        )}
        <button
          type='button'
          onClick={handleToggleDone}
          disabled={submitting}
          aria-pressed={item.done}
          className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-colors ${
            item.done
              ? 'bg-accent-emerald border-accent-emerald'
              : 'bg-bg-elevated border-border-card hover:border-accent-amber'
          }`}
        >
          {item.done ? (
            <CheckCircle2 size={20} className='text-[#060608]' />
          ) : null}
        </button>

        <div className='flex-1 min-w-0'>
          {editing ? (
            <form onSubmit={handleEditSave} className='flex items-center gap-2'>
              <Input
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={handleEditKeyDown}
                autoFocus
                className='flex-1'
              />
              <Button type='submit' variant='primary' loading={submitting} size='sm'>
                Save
              </Button>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={() => {
                  setEditing(false);
                  setEditText(item.text);
                  setError(undefined);
                }}
              >
                Cancel
              </Button>
            </form>
          ) : (
            <div className='flex items-center justify-between mb-1'>
              <div className={`text-sm ${
                item.done ? 'line-through text-text-dimmed-done' : 'text-text-primary'
              } truncate`}>
                {item.text}
              </div>
              <div className='flex items-center gap-1 ml-2'>
                {dueDateBadge}
                {draggable && (
                  <>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      disabled={!canMoveUp}
                      onClick={handleMoveUp}
                      aria-label='Move item up'
                      className='h-8 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 transition-colors'
                    >
                      <ArrowUp size={14} />
                    </Button>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      disabled={!canMoveDown}
                      onClick={handleMoveDown}
                      aria-label='Move item down'
                      className='h-8 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 transition-colors'
                    >
                      <ArrowDown size={14} />
                    </Button>
                  </>
                )}
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditing(true);
                  }}
                  className='h-8 w-8 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 transition-colors p-0'
                  aria-label='Edit item'
                >
                  <Pencil size={15} />
                </Button>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={handleDelete}
                  disabled={submitting}
                  className='h-8 px-3 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25 flex items-center gap-1.5 transition-colors'
                  aria-label='Delete item'
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>
          )}

          {error && (
            <div
              role='alert'
              className='mt-2 rounded-md border border-accent-danger bg-accent-danger-dim p-2 text-xs text-accent-danger'
            >
              {error}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

ItemRow.displayName = 'ItemRow';

export default ItemRow;
