import { useEffect, useRef, type RefObject } from 'react';

const FLICK_PX_PER_MS = 0.5;
const FLICK_MAX_MS = 250;

/**
 * Swipe back from the left edge (Phase 6.1): a drag that starts within `edge` px of the page's left side moves
 * the page with the finger. Past a third of its width, or a quick flick, calls onBack(dx) — the caller closes
 * the page from there. Otherwise it springs back (at once with Reduce Motion). Up-and-down drags stay scrolls.
 */
export function useEdgeSwipe(ref: RefObject<HTMLElement | null>, onBack: (dx: number) => void, opts: { edge?: number; reduced?: boolean } = {}): void {
  const latest = useRef({ onBack, reduced: !!opts.reduced });
  latest.current = { onBack, reduced: !!opts.reduced };
  const edge = opts.edge ?? 24;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let drag: { x: number; y: number; t: number; id: number; dx: number; sideways: boolean } | null = null;
    const reset = () => { el.classList.remove('swiping'); el.style.transform = ''; };

    const down = (e: PointerEvent) => {
      if (e.clientX - el.getBoundingClientRect().left > edge) return;
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, dx: 0, sideways: false };
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.sideways) {
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // a scroll
        drag.sideways = true;
        el.setPointerCapture?.(e.pointerId);
        el.classList.add('swiping');
      }
      drag.dx = Math.max(0, dx);
      el.style.transform = drag.dx ? `translateX(${drag.dx}px)` : '';
    };
    const up = (e: PointerEvent) => {
      const d = drag;
      drag = null;
      if (!d?.sideways || e.pointerId !== d.id) return;
      const dx = Math.max(0, e.clientX - d.x);
      const ms = Math.max(1, performance.now() - d.t);
      const width = el.getBoundingClientRect().width || window.innerWidth;
      const flick = ms <= FLICK_MAX_MS && dx > 20 && dx / ms > FLICK_PX_PER_MS;
      if (dx > width / 3 || flick) { el.classList.remove('swiping'); latest.current.onBack(dx); return; }
      reset();
      if (!latest.current.reduced && dx > 0 && typeof el.animate === 'function') {
        el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    };
    const cancel = () => { drag = null; reset(); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
    };
  }, [ref, edge]);
}

/** A page swiped past the threshold slides the rest of the way off to the right (fades with Reduce Motion). */
export async function slideAway(el: HTMLElement, fromX: number, reduced: boolean): Promise<void> {
  if (typeof el.animate !== 'function') return;
  const width = el.getBoundingClientRect().width || window.innerWidth;
  const frames = reduced
    ? [{ opacity: 1 }, { opacity: 0 }]
    : [{ transform: `translateX(${fromX}px)` }, { transform: `translateX(${width}px)` }];
  await el.animate(frames, { duration: reduced ? 120 : 180, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
}
