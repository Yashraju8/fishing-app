import { useRef } from 'react';
import { useReducedMotion } from './motion';
import { slideAway, useEdgeSwipe } from './useEdgeSwipe';

/** A page you can swipe away from the left edge: returns the ref for its root element. Closes once. */
export function useSwipeBackPage<T extends HTMLElement>(onClose: () => void) {
  const page = useRef<T>(null);
  const reduced = useReducedMotion();
  const closing = useRef(false);
  useEdgeSwipe(page, async dx => {
    if (closing.current) return;
    closing.current = true;
    if (page.current) await slideAway(page.current, dx, reduced);
    onClose();
  }, { reduced });
  return page;
}
