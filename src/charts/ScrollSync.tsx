import { createContext, useCallback, useContext, useRef, type ReactNode } from 'react';

interface Registry { add(el: HTMLElement): () => void }
const Ctx = createContext<Registry | null>(null);

/** Every chart inside scrolls sideways together, so the hours always line up. */
export function ScrollSync({ children }: { children: ReactNode }) {
  const els = useRef(new Set<HTMLElement>());
  const left = useRef(0);
  const reg = useRef<Registry>({
    add(el) {
      els.current.add(el);
      el.scrollLeft = left.current;
      const onScroll = () => {
        left.current = el.scrollLeft;
        for (const o of els.current) if (o !== el && o.scrollLeft !== left.current) o.scrollLeft = left.current;
      };
      el.addEventListener('scroll', onScroll, { passive: true });
      return () => { el.removeEventListener('scroll', onScroll); els.current.delete(el); };
    },
  });
  return <Ctx.Provider value={reg.current}>{children}</Ctx.Provider>;
}

/** Ref callback for a horizontally scrolling element; does nothing outside a ScrollSync. */
export function useSyncedScroll(): (el: HTMLElement | null) => void {
  const reg = useContext(Ctx);
  const off = useRef<(() => void) | null>(null);
  return useCallback((el: HTMLElement | null) => {
    off.current?.();
    off.current = el && reg ? reg.add(el) : null;
  }, [reg]);
}

/** Scroll every synced chart so `x` px sits near the left edge (used to start at "now"). */
export function useScrollTo() {
  return useCallback((root: HTMLElement | null, x: number) => {
    root?.querySelectorAll<HTMLElement>('.chart-scroll, .hour-strip').forEach(el => { el.scrollLeft = Math.max(0, x); });
  }, []);
}
