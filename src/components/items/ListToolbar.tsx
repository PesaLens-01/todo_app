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

const ListToolbar = ({
  filter,
  onFilterChange,
  counts,
  clearing,
  onClearCompleted,
}: ListToolbarProps) => {
  const tabLabel = (key: Filter) => {
    switch (key) {
      case 'all':
        return `All (${counts.all})`;
      case 'open':
        return `Open (${counts.open})`;
      case 'done':
        return `Done (${counts.done})`;
    }
  };

  const isActive = (key: Filter) => filter === key;

  const tabClass = (key: Filter) =>
    `flex-1 py-2.5 rounded-lg text-xs font-medium transition-colors ${
      isActive(key)
        ? 'bg-bg-glass-active text-accent-amber border border-accent-amber/30'
        : 'text-text-secondary hover:text-text-primary hover:bg-bg-elevated'
    }`;

  return (
    <div className='rounded-lg border border-border-card bg-bg-glass p-1 flex flex-col sm:flex-row gap-1'>
      <div className='flex-1 flex sm:justify-between'>
        <button
          type='button'
          role='tab'
          aria-pressed={isActive('all')}
          onClick={() => onFilterChange('all')}
          className={tabClass('all')}
        >
          {tabLabel('all')}
        </button>
        <button
          type='button'
          role='tab'
          aria-pressed={isActive('open')}
          onClick={() => onFilterChange('open')}
          className={tabClass('open')}
        >
          {tabLabel('open')}
        </button>
        <button
          type='button'
          role='tab'
          aria-pressed={isActive('done')}
          onClick={() => onFilterChange('done')}
          className={tabClass('done')}
        >
          {tabLabel('done')}
        </button>
      </div>
      {counts.done > 0 && (
        <div className='flex-1 flex justify-end sm:justify-start'>
          <Button
            type='button'
            variant='danger'
            size='sm'
            disabled={clearing}
            loading={clearing}
            onClick={onClearCompleted}
            className='h-10 px-3'
          >
            Clear Completed
          </Button>
        </div>
      )}
    </div>
  );
};

ListToolbar.displayName = 'ListToolbar';

export default ListToolbar;
