'use client';

import {
  useCallback,
  useEffect,
  useState,
} from 'react';
import { useParams } from 'next/navigation';
import { Plus, LayoutGrid, Circle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { listsApi, itemsApi } from '@/lib/api-client';
import type { TodoItem } from '@/lib/types';
import AddItemForm from '@/components/items/AddItemForm';
import ItemRow from '@/components/items/ItemRow';
import ListToolbar from '@/components/items/ListToolbar';

export default function ListDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [list, setList] = useState<{ id: string; name: string; open_count: number; created_at: string } | null>(null);
  const [items, setItems] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>(undefined);
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all');
  const [clearing, setClearing] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const [listData, itemsData] = await Promise.all([
        listsApi.getOne(id!),
        itemsApi.getAll(id!),
      ]);
      setList(listData);
      setItems(itemsData);
    } catch (err) {
      if (err instanceof Error && (err as any).status === 404) {
        setError('List not found.');
      } else {
        setError('Failed to load list.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    fetchData();

    const handleListsChanged = () => fetchData();
    window.addEventListener('lists:changed', handleListsChanged);
    return () => window.removeEventListener('lists:changed', handleListsChanged);
  }, [id, fetchData]);

  const openItems = items.filter((i) => !i.done);
  const doneItems = items.filter((i) => i.done);
  const openCount = openItems.length;
  const counts = { all: items.length, open: openItems.length, done: doneItems.length };
  const overdueCount = items.filter(
    (i) => !i.done && !!i.due_date && i.due_date < new Date().toISOString().split('T')[0],
  ).length;

  const filteredItems =
    filter === 'open' ? openItems : filter === 'done' ? doneItems : items;

  const handleItemAdded = (item: TodoItem) => {
    setItems((prev) => [item, ...prev]);
    window.dispatchEvent(new CustomEvent('lists:changed'));
  };

  const handleItemUpdated = (updated: TodoItem) => {
    setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    window.dispatchEvent(new CustomEvent('lists:changed'));
  };

  const handleItemDeleted = (itemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    window.dispatchEvent(new CustomEvent('lists:changed'));
  };

  const handleClearCompleted = async () => {
    setClearing(true);
    try {
      await itemsApi.clearCompleted(id!);
      setItems((prev) => prev.filter((i) => !i.done));
      window.dispatchEvent(new CustomEvent('lists:changed'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear completed items.');
    } finally {
      setClearing(false);
    }
  };

  const handleReorder = async (newItemIds: string[]) => {
    const previous = items;
    const newItems = newItemIds
      .map((itemId) => previous.find((i) => i.id === itemId))
      .filter(Boolean) as TodoItem[];

    setItems(newItems);
    setReordering(true);
    try {
      await itemsApi.reorder(id!, newItemIds);
      window.dispatchEvent(new CustomEvent('lists:changed'));
    } catch (err) {
      setItems(previous);
      setError(err instanceof Error ? err.message : 'Failed to reorder items.');
    } finally {
      setReordering(false);
    }
  };

  if (loading) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[400px] text-text-muted'>
        Loading list…
      </div>
    );
  }

  if (error) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[400px] text-center px-6'>
        <p className='text-accent-danger mb-4'>{error}</p>
      </div>
    );
  }

  if (!list) {
    return (
      <div className='flex flex-col items-center justify-center min-h-[400px] text-center px-6 text-text-muted'>
        List not found.
      </div>
    );
  }

  return (
    <div className='flex-1 min-h-0 flex flex-col space-y-6'>
        <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-start'>
          <div>
            <h1 className='text-xl font-bold text-text-primary'>{list.name}</h1>
            {openCount > 0 && (
              <span
                className={`inline-flex items-center justify-center min-w-[20px] h-5 rounded-full px-1.5 text-[10px] font-medium ${
                  openCount > 0
                    ? 'bg-accent-emerald-dim text-accent-emerald'
                    : 'bg-bg-elevated text-text-muted'
                }`}
              >
                {openCount} open
              </span>
            )}
          </div>
        </div>

      <div className='grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6'>
        <div
          className='rounded-xl border border-border-card bg-bg-surface p-4 hover:border-border-active transition-colors group'
        >
          <div className='flex items-center gap-2 mb-1'>
            <div className='w-6 h-6 rounded-md bg-accent-amber flex items-center justify-center text-[#060608] font-bold text-[10px]'>
              <LayoutGrid size={14} />
            </div>
            <span className='text-xs font-semibold text-text-secondary uppercase tracking-wider'>
              Total
            </span>
          </div>
          <div className='text-2xl font-bold font-mono text-text-primary'>{counts.all}</div>
          <p className='text-[10px] text-text-muted mt-1'>items in list</p>
        </div>

        <div
          className='rounded-xl border border-border-card bg-bg-surface p-4 hover:border-border-active transition-colors group'
        >
          <div className='flex items-center gap-2 mb-1'>
            <div className='w-6 h-6 rounded-md bg-accent-emerald flex items-center justify-center text-[#060608] font-bold text-[10px]'>
              <Circle size={14} />
            </div>
            <span className='text-xs font-semibold text-text-secondary uppercase tracking-wider'>
              Open
            </span>
          </div>
          <div className='text-2xl font-bold font-mono text-text-primary'>{openCount}</div>
          <p className='text-[10px] text-text-muted mt-1'>not started</p>
        </div>

        <div
          className='rounded-xl border border-border-card bg-bg-surface p-4 hover:border-border-active transition-colors group'
        >
          <div className='flex items-center gap-2 mb-1'>
            <div className='w-6 h-6 rounded-md bg-accent-danger flex items-center justify-center text-[#060608] font-bold text-[10px]'>
              <AlertCircle size={14} />
            </div>
            <span className='text-xs font-semibold text-text-secondary uppercase tracking-wider'>
              Overdue
            </span>
          </div>
          <div className='text-2xl font-bold font-mono text-text-primary'>{overdueCount}</div>
          <p className='text-[10px] text-text-muted mt-1'>past due date</p>
        </div>

        <div
          className='rounded-xl border border-border-card bg-bg-surface p-4 hover:border-border-active transition-colors group'
        >
          <div className='flex items-center gap-2 mb-1'>
            <div className='w-6 h-6 rounded-md bg-accent-emerald flex items-center justify-center text-[#060608] font-bold text-[10px]'>
              <CheckCircle2 size={14} />
            </div>
            <span className='text-xs font-semibold text-text-secondary uppercase tracking-wider'>
              Done
            </span>
          </div>
          <div className='text-2xl font-bold font-mono text-text-primary'>{counts.done}</div>
          <p className='text-[10px] text-text-muted mt-1'>completed</p>
        </div>
      </div>

      <AddItemForm listId={id} onAdded={handleItemAdded} />

      <ListToolbar
        filter={filter}
        onFilterChange={setFilter}
        counts={counts}
        clearing={clearing}
        onClearCompleted={handleClearCompleted}
      />

      <div className='flex-1 min-h-0 overflow-y-auto px-4 py-2 space-y-3 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent'>
        {filteredItems.length === 0 ? (
          <div className='flex flex-col items-center justify-center py-12 text-center text-text-muted'>
            {filter === 'done'
              ? 'No completed items yet.'
              : filter === 'open'
                ? 'No open items yet.'
                : 'No items yet — add your first task above.'}
          </div>
        ) : (
          <>
            {filteredItems.map((item, index) => {
              const isDragging = draggedId === item.id;
              const isDone = item.done;
              const allItems = items;
              const currentIndex = allItems.findIndex((i) => i.id === item.id);

              return (
                <ItemRow
                  key={item.id}
                  item={item}
                  onUpdated={handleItemUpdated}
                  onDeleted={handleItemDeleted}
                  draggable={filter === 'all'}
                  isDragging={isDragging}
                  onDragStart={() => setDraggedId(item.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                  }}
                  onDrop={() => {
                    if (!draggedId) return;
                    const newOrder = allItems.filter((i) => i.id !== draggedId);
                    const insertAt = currentIndex;
                    newOrder.splice(insertAt, 0, allItems.find((i) => i.id === draggedId)!);
                    handleReorder(newOrder.map((i) => i.id));
                    setDraggedId(null);
                  }}
                  onDragEnd={() => setDraggedId(null)}
                  canMoveUp={currentIndex > 0}
                  canMoveDown={currentIndex < allItems.length - 1}
                  onMoveUp={() => {
                    if (currentIndex <= 0) return;
                    const newOrder = [...allItems];
                    [newOrder[currentIndex - 1], newOrder[currentIndex]] = [
                      newOrder[currentIndex],
                      newOrder[currentIndex - 1],
                    ];
                    handleReorder(newOrder.map((i) => i.id));
                  }}
                  onMoveDown={() => {
                    if (currentIndex >= allItems.length - 1) return;
                    const newOrder = [...allItems];
                    [newOrder[currentIndex + 1], newOrder[currentIndex]] = [
                      newOrder[currentIndex],
                      newOrder[currentIndex + 1],
                    ];
                    handleReorder(newOrder.map((i) => i.id));
                  }}
                />
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
