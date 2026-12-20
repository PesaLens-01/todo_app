'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';

// Space between cards. Must match the `space-y-2` on the list.
const GAP = 8;
const SETTLE_MS = 220;

type Slot = { id: string; top: number; height: number };
type Drag = { id: string; from: number; target: number; dy: number; settling: boolean };
type Info = { slots: Slot[]; from: number; startY: number; startScroll: number; pointerY: number };

/**
 * Drag a card with a finger or mouse. The card follows the pointer, the cards
 * it passes slide out of the way, and on release it settles into its new slot
 * before the real order is saved. Works with touch, which the browser's own
 * drag and drop does not.
 */
export function useDragReorder(onMove: (from: number, to: number) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const info = useRef<Info | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const update = useCallback((next: Drag | null) => {
    dragRef.current = next;
    setDrag(next);
  }, []);

  // Work out where the dragged card is now and which slot it is over.
  const compute = useCallback(() => {
    const i = info.current;
    const d = dragRef.current;
    if (!i || !d || d.settling) return;

    const dy = i.pointerY - i.startY + (window.scrollY - i.startScroll);
    const me = i.slots[i.from];
    const center = me.top + me.height / 2 + dy;

    let down = 0;
    let up = 0;
    i.slots.forEach((s, j) => {
      const mid = s.top + s.height / 2;
      if (j > i.from && mid < center) down++;
      if (j < i.from && mid > center) up++;
    });

    const target = i.from + down - up;
    if (dy !== d.dy || target !== d.target) update({ ...d, dy, target });
  }, [update]);

  const release = useCallback(
    (commit: boolean) => {
      const d = dragRef.current;
      const i = info.current;
      if (!d || !i || d.settling) return;

      const target = commit ? d.target : d.from;
      // How far the card must travel to sit in its target slot.
      let offset = 0;
      if (target > d.from) {
        for (let j = d.from + 1; j <= target; j++) offset += i.slots[j].height + GAP;
      } else if (target < d.from) {
        for (let j = target; j < d.from; j++) offset -= i.slots[j].height + GAP;
      }

      update({ ...d, target, dy: offset, settling: true });
      window.setTimeout(() => {
        if (target !== d.from) onMoveRef.current(d.from, target);
        info.current = null;
        update(null);
      }, SETTLE_MS);
    },
    [update],
  );

  const start = useCallback(
    (e: ReactPointerEvent, id: string) => {
      if (dragRef.current) return;
      const slots = Array.from(document.querySelectorAll<HTMLElement>('[data-item-id]')).map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.dataset.itemId ?? '', top: r.top + window.scrollY, height: r.height };
      });
      const from = slots.findIndex((s) => s.id === id);
      if (from < 0) return;

      info.current = { slots, from, startY: e.clientY, startScroll: window.scrollY, pointerY: e.clientY };
      update({ id, from, target: from, dy: 0, settling: false });
    },
    [update],
  );

  const active = drag !== null && !drag.settling;
  useEffect(() => {
    if (!active) return;

    const move = (e: PointerEvent) => {
      if (info.current) info.current.pointerY = e.clientY;
      compute();
    };
    const up = () => release(true);
    const cancel = () => release(false);

    // Scroll the page when the pointer is near the top or bottom edge.
    const scroller = window.setInterval(() => {
      const y = info.current?.pointerY ?? 0;
      if (y < 90) window.scrollBy(0, -14);
      else if (y > window.innerHeight - 90) window.scrollBy(0, 14);
      compute();
    }, 16);

    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.clearInterval(scroller);
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
  }, [active, compute, release]);

  /** Inline style for the card at `index`: it follows the pointer, or slides to make room. */
  const styleFor = (id: string, index: number): CSSProperties | undefined => {
    const i = info.current;
    if (!drag || !i) return undefined;

    if (drag.id === id) {
      return {
        transform: `translateY(${drag.dy}px) scale(${drag.settling ? 1 : 1.03})`,
        transition: drag.settling ? `transform ${SETTLE_MS}ms ease` : 'none',
        zIndex: 30,
        position: 'relative',
      };
    }

    const room = i.slots[i.from].height + GAP;
    let shift = 0;
    if (drag.target > drag.from && index > drag.from && index <= drag.target) shift = -room;
    else if (drag.target < drag.from && index >= drag.target && index < drag.from) shift = room;
    return { transform: `translateY(${shift}px)`, transition: 'transform 200ms ease' };
  };

  return { drag, start, styleFor };
}
