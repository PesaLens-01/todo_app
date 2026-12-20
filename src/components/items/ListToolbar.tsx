'use client';

import * as React from 'react';
import Button from '@/components/ui/Button';

type Filter = 'all' | 'open' | 'done';

export interface ListToolbarProps {
  filter: Filter;
  onFilterChange: (next: Filter) => void;
  counts: { all: number; open: number; done: number };
  clearing: boolean;
  onClearCompleted: () => void;
}

const LABELS: Record<Filter, string> = { all: 'All', open: 'Open', done: 'Done' };

const ListToolbar = ({ filter, onFilterChange, counts, clearing, onClearCompleted }: ListToolbarProps) => {
  return (
    <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
      <div role='group' aria-label='Filter items' className='flex gap-1 rounded-full bg-paper-sunk p-1'>
        {(Object.keys(LABELS) as Filter[]).map((key) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type='button'
              aria-pressed={active}
              onClick={() => onFilterChange(key)}
              className={`min-h-10 whitespace-nowrap rounded-full px-3 text-sm transition ${
                active ? 'bg-card font-semibold text-ink shadow-card ring-1 ring-rule' : 'text-ink-soft hover:text-ink'
              }`}
            >
              {LABELS[key]} <span className='font-serif italic text-ink-faint'>{counts[key]}</span>
            </button>
          );
        })}
      </div>
      {counts.done > 0 && (
        <Button type='button' variant='danger' size='sm' aria-label='Clear completed items' disabled={clearing} loading={clearing} onClick={onClearCompleted}>
          Clear completed
        </Button>
      )}
    </div>
  );
};

ListToolbar.displayName = 'ListToolbar';

export default ListToolbar;
