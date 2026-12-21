'use client';

import { useCallback, useEffect, useState } from 'react';
import { listsApi } from '@/lib/api-client';
import type { TodoList } from '@/lib/types';
import CreateListForm from '@/components/lists/CreateListForm';
import ListCard from '@/components/lists/ListCard';
import ConfirmModal from '@/components/ui/ConfirmModal';
import Button from '@/components/ui/Button';

export default function ListsPage() {
  const [lists, setLists] = useState<TodoList[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TodoList | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchLists = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setLists(await listsApi.getAll());
    } catch {
      setError('Failed to load lists.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLists();
  }, [fetchLists]);

  const totalOpen = lists.reduce((sum, l) => sum + l.open_count, 0);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setConfirmLoading(true);
    try {
      await listsApi.remove(deleteTarget.id);
      setLists((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      setError('Failed to delete list.');
      setDeleteTarget(null);
    } finally {
      setConfirmLoading(false);
    }
  };

  if (loading) {
    return (
      <p role='status' className='py-16 text-center font-serif italic text-ink-faint'>
        Loading…
      </p>
    );
  }

  if (error && lists.length === 0) {
    return (
      <div className='py-16 text-center'>
        <p className='mb-4 italic text-accent'>{error}</p>
        <Button variant='secondary' onClick={fetchLists}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className='space-y-8'>
      <header>
        <h1 className='font-serif text-5xl font-semibold tracking-tight'>Lists</h1>
        <p aria-live='polite' className='mt-1 font-serif italic text-ink-soft'>
          {lists.length} {lists.length === 1 ? 'list' : 'lists'}, {totalOpen} open{' '}
          {totalOpen === 1 ? 'item' : 'items'}
        </p>
      </header>

      <CreateListForm onCreated={(list) => setLists((prev) => [list, ...prev])} />

      {error && (
        <p role='alert' className='text-sm italic text-accent'>
          {error}
        </p>
      )}

      {lists.length === 0 ? (
        <p className='py-10 text-center font-serif italic text-ink-faint'>
          No lists yet. Name your first one above.
        </p>
      ) : (
        <div className='space-y-3'>
          {lists.map((list) => (
            <ListCard
              key={list.id}
              list={list}
              onRenamed={(updated) =>
                setLists((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
              }
              onDeleteRequest={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title='Delete this list?'
        message={`“${deleteTarget?.name ?? ''}” and all its items will be gone for good.`}
        confirmLabel='Delete'
        cancelLabel='Keep it'
        loading={confirmLoading}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
