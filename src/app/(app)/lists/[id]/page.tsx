'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { listsApi, itemsApi, ApiClientError } from '@/lib/api-client';
import type { TodoItem, TodoList } from '@/lib/types';
import AddItemForm from '@/components/items/AddItemForm';
import ItemRow from '@/components/items/ItemRow';
import ListToolbar from '@/components/items/ListToolbar';

type Filter = 'all' | 'open' | 'done';

export default function ListDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [list, setList] = useState<TodoList | null>(null);
  const [items, setItems] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | undefined>(undefined);
  const [actionError, setActionError] = useState<string | undefined>(undefined);
  const [filter, setFilter] = useState<Filter>('all');
  const [clearing, setClearing] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const overRef = useRef<string | null>(null);
  const pointerY = useRef(0);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError(undefined);
    try {
      const [listData, itemsData] = await Promise.all([listsApi.getOne(id), itemsApi.getAll(id)]);
      setList(listData);
      setItems(itemsData);
    } catch (err) {
      setLoadError(
        err instanceof ApiClientError && err.status === 404 ? 'List not found.' : 'Failed to load list.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) fetchData();
  }, [id, fetchData]);

  const openItems = items.filter((i) => !i.done);
  const doneItems = items.filter((i) => i.done);
  const counts = { all: items.length, open: openItems.length, done: doneItems.length };
  const visibleItems = filter === 'open' ? openItems : filter === 'done' ? doneItems : items;

  const handleClearCompleted = async () => {
    setClearing(true);
    setActionError(undefined);
    try {
      await itemsApi.clearCompleted(id);
      setItems((prev) => prev.filter((i) => !i.done));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to clear completed items.');
    } finally {
      setClearing(false);
    }
  };

  const handleReorder = async (newItemIds: string[]) => {
    const previous = items;
    const reordered = newItemIds
      .map((itemId) => previous.find((i) => i.id === itemId))
      .filter(Boolean) as TodoItem[];

    setItems(reordered);
    setActionError(undefined);
    try {
      await itemsApi.reorder(id, newItemIds);
    } catch (err) {
      setItems(previous);
      setActionError(err instanceof Error ? err.message : 'Failed to reorder items.');
    }
  };

  const moveItem = (from: number, to: number) => {
    if (from < 0 || to < 0 || from >= items.length || to >= items.length || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    handleReorder(next.map((i) => i.id));
  };

  // Always call the latest moveItem from the drag listeners below.
  const dropRef = useRef<(draggedId: string, overId: string) => void>(() => {});
  dropRef.current = (from, to) =>
    moveItem(
      items.findIndex((i) => i.id === from),
      items.findIndex((i) => i.id === to),
    );

  // Finger or mouse drag. Pointer events work on touch screens, which the
  // browser's built-in drag and drop does not.
  useEffect(() => {
    if (!draggedId) return;

    const track = (e: PointerEvent) => {
      pointerY.current = e.clientY;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const id = el?.closest('[data-item-id]')?.getAttribute('data-item-id') ?? null;
      const next = id && id !== draggedId ? id : null;
      overRef.current = next;
      setOverId(next);
    };

    const finish = (e: PointerEvent) => {
      if (e.type === 'pointerup' && overRef.current) dropRef.current(draggedId, overRef.current);
      overRef.current = null;
      setOverId(null);
      setDraggedId(null);
    };

    // Scroll the page when the finger is near the top or bottom edge.
    const scroller = window.setInterval(() => {
      const y = pointerY.current;
      if (y < 90) window.scrollBy(0, -14);
      else if (y > window.innerHeight - 90) window.scrollBy(0, 14);
    }, 16);

    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', track);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    return () => {
      window.clearInterval(scroller);
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', track);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
    };
  }, [draggedId]);

  if (loading) {
    return <p className='py-16 text-center font-serif italic text-ink-faint'>Loading…</p>;
  }

  if (loadError || !list) {
    return (
      <div className='py-16 text-center'>
        <p className='mb-4 italic text-accent'>{loadError ?? 'List not found.'}</p>
        <Link href='/lists' className='underline decoration-rule underline-offset-4 hover:decoration-ink'>
          Back to lists
        </Link>
      </div>
    );
  }

  return (
    <div className='space-y-8'>
      <header>
        <Link
          href='/lists'
          className='inline-flex min-h-11 items-center text-sm text-ink-soft transition hover:text-accent'
        >
          ← All lists
        </Link>
        <h1 className='mt-1 break-words font-serif text-5xl font-semibold leading-tight tracking-tight'>
          {list.name}
        </h1>
        <p aria-live='polite' className='mt-1 font-serif italic text-ink-soft'>
          {counts.open} open, {counts.done} done
        </p>
      </header>

      <AddItemForm listId={id} onAdded={(item) => setItems((prev) => [item, ...prev])} />

      <section>
        <ListToolbar
          filter={filter}
          onFilterChange={setFilter}
          counts={counts}
          clearing={clearing}
          onClearCompleted={handleClearCompleted}
        />

        {actionError && (
          <p role='alert' className='mt-3 text-sm italic text-accent'>
            {actionError}
          </p>
        )}

        {visibleItems.length === 0 ? (
          <p className='py-12 text-center font-serif italic text-ink-faint'>
            {filter === 'done'
              ? 'Nothing is done yet.'
              : filter === 'open'
                ? 'Nothing left to do.'
                : 'No items yet. Add the first one above.'}
          </p>
        ) : (
          <ol className='space-y-2'>
            {visibleItems.map((item, index) => {
              const position = items.findIndex((i) => i.id === item.id);
              return (
                <ItemRow
                  key={item.id}
                  item={item}
                  number={index + 1}
                  onUpdated={(updated) =>
                    setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
                  }
                  onDeleted={(itemId) => setItems((prev) => prev.filter((i) => i.id !== itemId))}
                  draggable={filter === 'all'}
                  isDragging={draggedId === item.id}
                  isOver={overId === item.id}
                  onHandlePointerDown={(e) => {
                    e.preventDefault();
                    pointerY.current = e.clientY;
                    setDraggedId(item.id);
                  }}
                  canMoveUp={position > 0}
                  canMoveDown={position < items.length - 1}
                  onMoveUp={() => moveItem(position, position - 1)}
                  onMoveDown={() => moveItem(position, position + 1)}
                />
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
