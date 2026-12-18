'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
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
      const data = await listsApi.getAll();
      setLists(data);
    } catch {
      setError('Failed to load lists.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLists();

    const handleListsChanged = () => fetchLists();
    window.addEventListener('lists:changed', handleListsChanged);
    return () => window.removeEventListener('lists:changed', handleListsChanged);
  }, [fetchLists]);

  const totalOpen = lists.reduce((sum, l) => sum + l.open_count, 0);
  const listsWithOpen = lists.filter((l) => l.open_count > 0).length;
  const allClear = lists.filter((l) => l.open_count === 0).length;

  const handleCreated = (list: TodoList) => {
    setLists((prev) => [list, ...prev]);
    window.dispatchEvent(new CustomEvent('lists:changed'));
  };

  const handleRenamed = (updated: TodoList) => {
    setLists((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    window.dispatchEvent(new CustomEvent('lists:changed'));
  };

  const handleDeleteRequest = (list: TodoList) => {
    setDeleteTarget(list);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setConfirmLoading(true);
    try {
      await listsApi.remove(deleteTarget.id);
      setLists((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      setDeleteTarget(null);
      window.dispatchEvent(new CustomEvent('lists:changed'));
    } catch {
      setError('Failed to delete list.');
    } finally {
      setConfirmLoading(false);
    }
  };

  if (loading) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[400px] text-text-muted'>
        Loading lists…
      </div>
    );
  }

  if (error && lists.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[400px] text-center px-6'>
        <p className='text-accent-danger mb-4'>{error}</p>
        <Button variant='primary' onClick={fetchLists}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className='space-y-8'>
      <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
        <div>
          <h1 className='text-xl font-bold text-text-primary'>My Lists</h1>
          <p className='text-sm text-text-secondary'>
            {lists.length} list{lists.length !== 1 ? 's' : ''} ·
            {totalOpen} open task{totalOpen !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      <div className='grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6'>
        <div
          className='rounded-xl border border-border-card bg-bg-surface p-4 hover:border-border-active transition-colors group'
        >
          <div className='flex items-center gap-2 mb-1'>
            <div className='w-6 h-6 rounded-md bg-amber-500 flex items-center justify-center text-[#060608] font-bold text-[10px]'>
              <Plus size={14} />
            </div>
            <span className='text-xs font-semibold text-text-secondary uppercase tracking-wider'>
              Total Lists
            </span>
          </div>
          <div className='text-2xl font-bold font-mono text-text-primary'>{lists.length}</div>
          <p className='text-[10px] text-text-muted mt-1'>active lists</p>
        </div>

        <div
          className='rounded-xl border border-border-card bg-bg-surface p-4 hover:border-border-active transition-colors group'
        >
          <div className='flex items-center gap-2 mb-1'>
            <div className='w-6 h-6 rounded-md bg-amber-500 flex items-center justify-center text-[#060608] font-bold text-[10px]'>
              <Plus size={14} />
            </div>
            <span className='text-xs font-semibold text-text-secondary uppercase tracking-wider'>
              Open Tasks
            </span>
          </div>
          <div className='text-2xl font-bold font-mono text-text-primary'>{totalOpen}</div>
          <p className='text-[10px] text-text-muted mt-1'>across all lists</p>
        </div>

        <div
          className='rounded-xl border border-border-card bg-bg-surface p-4 hover:border-border-active transition-colors group'
        >
          <div className='flex items-center gap-2 mb-1'>
            <div className='w-6 h-6 rounded-md bg-rose-500 flex items-center justify-center text-[#060608] font-bold text-[10px]'>
              <Plus size={14} />
            </div>
            <span className='text-xs font-semibold text-text-secondary uppercase tracking-wider'>
              Lists with Open
            </span>
          </div>
          <div className='text-2xl font-bold font-mono text-text-primary'>{listsWithOpen}</div>
          <p className='text-[10px] text-text-muted mt-1'>need attention</p>
        </div>

        <div
          className='rounded-xl border border-border-card bg-bg-surface p-4 hover:border-border-active transition-colors group'
        >
          <div className='flex items-center gap-2 mb-1'>
            <div className='w-6 h-6 rounded-md bg-emerald-500 flex items-center justify-center text-[#060608] font-bold text-[10px]'>
              <Plus size={14} />
            </div>
            <span className='text-xs font-semibold text-text-secondary uppercase tracking-wider'>
              All Clear
            </span>
          </div>
          <div className='text-2xl font-bold font-mono text-text-primary'>{allClear}</div>
          <p className='text-[10px] text-text-muted mt-1'>completed</p>
        </div>
      </div>

      <CreateListForm onCreated={handleCreated} />

      {lists.length === 0 ? (
        <div className='flex flex-col items-center justify-center py-12 text-center text-text-muted'>
          No lists yet — create your first list above.
        </div>
      ) : (
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'>
          {lists.map((list) => (
            <ListCard
              key={list.id}
              list={list}
              onRenamed={handleRenamed}
              onDeleteRequest={handleDeleteRequest}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title='Delete list'
        message={`Delete '${deleteTarget?.name ?? ''}' and all its items? This cannot be undone.`}
        confirmLabel='Delete'
        cancelLabel='Cancel'
        loading={confirmLoading}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
