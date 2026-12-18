'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { listsApi, ApiClientError } from '@/lib/api-client';
import type { TodoList } from '@/lib/types';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export interface ListCardProps {
  list: TodoList;
  onRenamed: (updated: TodoList) => void;
  onDeleteRequest: (list: TodoList) => void;
}

const ListCard = ({ list, onRenamed, onDeleteRequest }: ListCardProps) => {
  const [renaming, setRenaming] = useState(false);
  const [renameName, setRenameName] = useState(list.name);
  const [renameError, setRenameError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRenameError(undefined);
    setError(undefined);

    const trimmed = renameName.trim();
    if (!trimmed) {
      setRenameError('List name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await listsApi.rename(list.id, trimmed);
      setRenaming(false);
      onRenamed(updated);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fields?.name) {
          setRenameError(err.fields.name);
        } else {
          setError(err.message || 'Failed to rename list.');
        }
      } else {
        setError('Failed to rename list.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setRenaming(false);
      setRenameName(list.name);
      setRenameError(undefined);
    }
  };

  const handleDeleteClick = () => {
    onDeleteRequest(list);
  };

  return (
    <article className='rounded-xl border border-border-card bg-bg-surface p-4 transition-colors hover:border-amber-500/30 group'>
      {renaming ? (
        <form onSubmit={handleRenameSubmit} className='flex items-center gap-2'>
          <Input
            value={renameName}
            onChange={(e) => setRenameName(e.target.value)}
            onKeyDown={handleRenameKeyDown}
            error={renameError}
            autoFocus
            className='flex-1 min-w-[120px]'
          />
          <Button type='submit' variant='primary' loading={submitting} size='sm'>
            Save
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => {
              setRenaming(false);
              setRenameName(list.name);
              setRenameError(undefined);
            }}
          >
            Cancel
          </Button>
        </form>
      ) : (
        <>
          <div className='flex items-center justify-between mb-3'>
            <div className='flex items-center gap-2'>
              <Link
                href={`/lists/${list.id}`}
                className='truncate text-sm font-semibold text-text-primary hover:text-accent-amber transition-colors'
              >
                {list.name}
              </Link>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={(e) => {
                  e.stopPropagation();
                  setRenaming(true);
                  setRenameName(list.name);
                }}
                aria-label='Rename list'
                className='h-8 w-8 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 transition-colors p-0'
              >
                <Pencil size={15} />
              </Button>
            </div>
          </div>
          <div className='flex items-center justify-between pt-3'>
            <span
              className={`inline-flex items-center justify-center min-w-[20px] h-5 rounded-full px-1.5 text-[10px] font-medium border ${
                list.open_count > 0
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
              }`}
            >
              {list.open_count > 0 ? list.open_count : <CheckCircle2 size={10} />}
            </span>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteClick();
              }}
              className='h-8 px-3 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25 flex items-center gap-1.5 transition-colors'
              aria-label='Delete list'
            >
              <Trash2 size={14} />
              Delete
            </Button>
          </div>
          {error && (
            <div
              role='alert'
              className='mt-2 rounded-md border border-accent-danger bg-accent-danger-dim p-2 text-xs text-accent-danger'
            >
              {error}
            </div>
          )}
        </>
      )}
    </article>
  );
};

ListCard.displayName = 'ListCard';

export default ListCard;
