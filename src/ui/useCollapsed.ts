import { useEffect, useState, type RefObject } from 'react';

/** True once the big title has scrolled up under the top bar (Phase 6.1 collapsing titles). */
export function useCollapsed(ref: RefObject<Element | null>): boolean {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(entries => {
      const e = entries[entries.length - 1];
      // Out of view above the bar: collapsed. Out of view because its page is hidden (zero box): leave it.
      if (e.isIntersecting) setCollapsed(false);
      else if (e.boundingClientRect.bottom <= 0 || e.boundingClientRect.top < 0) setCollapsed(true);
    }, { rootMargin: '-56px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return collapsed;
}
