import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';

/** True once the big title has scrolled up under the top bar (Phase 6.1 collapsing titles).
 *  It follows the ref to whatever element is there now: the Guides page swaps its title out
 *  for Getting started and back, and the new title must be watched, not the old one. */
export function useCollapsed(ref: RefObject<Element | null>): boolean {
  const [collapsed, setCollapsed] = useState(false);
  const [el, setEl] = useState<Element | null>(null);
  // After every render: pick up a title that has been swapped in or taken away.
  useLayoutEffect(() => {
    if (ref.current !== el) setEl(ref.current);
  });
  useEffect(() => {
    setCollapsed(false);
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(entries => {
      const e = entries[entries.length - 1];
      const box = e.boundingClientRect;
      // An empty box means its page is hidden or the title has gone: leave things as they are.
      if (!e.target.isConnected || (box.width === 0 && box.height === 0)) return;
      if (e.isIntersecting) setCollapsed(false);
      else if (box.bottom <= 0 || box.top < 0) setCollapsed(true);
    }, { rootMargin: '-56px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [el]);
  return collapsed;
}
