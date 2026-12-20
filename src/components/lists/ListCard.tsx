'use client';

import { useState } from 'react';
import Link from 'next/link';
import { listsApi, ApiClientError } from '@/lib/api-client';
import type { TodoList } from '@/lib/types';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export interface ListCardProps {
  list: TodoList;
  onRenamed: (updated: TodoList) => void;
  onDeleteRequest: (list: TodoList) => void;
}

// One list, set like a dictionary entry: headword, a small italic label, then actions.
const ListCard = ({ list, onRenamed, onDeleteRequest }: ListCardProps) => {
  const [renaming, setRenaming] = useState(false);
  const [renameName, setRenameName] = useState(list.name);
  const [renameError, setRenameError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const stopRenaming = () => {
    setRenaming(false);
    setRenameName(list.name);
    setRenameError(undefined);
  };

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

  const openLabel = list.open_count === 0 ? 'all done' : `${list.open_count} open`;

  return (
    <article className='rise rounded-2xl border border-rule bg-card px-5 py-4 shadow-card transition hover:shadow-lift'>
      {renaming ? (
        <form onSubmit={handleRenameSubmit} noValidate>
          <Input
            value={renameName}
            onChange={(e) => setRenameName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') stopRenaming();
            }}
            error={renameError}
            autoFocus
            aria-label='New list name'
          />
          <div className='mt-1 flex gap-2'>
            <Button type='submit' variant='ghost' size='sm' loading={submitting}>
              Save
            </Button>
            <Button type='button' variant='ghost' size='sm' onClick={stopRenaming}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
            <Link
              href={`/lists/${list.id}`}
              className='font-serif text-2xl font-semibold leading-tight hover:text-accent'
            >
              {list.name}
            </Link>
            <span
              className={`rounded-full px-2.5 py-0.5 font-serif text-sm italic ${
                list.open_count === 0 ? 'bg-paper-sunk text-ink-faint' : 'bg-accent/10 text-accent'
              }`}
            >
              {openLabel}
            </span>
          </div>
          <div className='-ml-2.5 mt-1.5 flex items-center gap-1 text-sm'>
            <Button
              type='button'
              variant='ghost'
              size='xs'
              onClick={() => setRenaming(true)}
              aria-label={`Rename “${list.name}”`}
            >
              Rename
            </Button>
            <span aria-hidden='true' className='text-ink-faint'>
              ·
            </span>
            <Button
              type='button'
              variant='danger'
              size='xs'
              onClick={() => onDeleteRequest(list)}
              aria-label={`Delete “${list.name}”`}
            >
              Delete
            </Button>
          </div>
          {error && (
            <p role='alert' className='mt-2 text-sm italic text-accent'>
              {error}
            </p>
          )}
        </>
      )}
    </article>
  );
};

ListCard.displayName = 'ListCard';

export default ListCard;
