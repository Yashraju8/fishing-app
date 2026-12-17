import { act, renderHook } from '@testing-library/react';
import { prefersReducedMotion, useReducedMotion } from './motion';

function mockMatchMedia(matches: boolean) {
  const listeners: ((e: { matches: boolean }) => void)[] = [];
  const mql = { matches, addEventListener: (_: string, f: (e: { matches: boolean }) => void) => listeners.push(f), removeEventListener: () => {} };
  window.matchMedia = vi.fn(() => mql) as unknown as typeof window.matchMedia;
  return { flip(to: boolean) { mql.matches = to; listeners.forEach(f => f({ matches: to })); } };
}

it('useReducedMotion follows the setting', () => {
  const m = mockMatchMedia(true);
  const { result } = renderHook(() => useReducedMotion());
  expect(result.current).toBe(true);
  act(() => m.flip(false));
  expect(result.current).toBe(false);
  expect(prefersReducedMotion()).toBe(false);
});
it('no matchMedia means motion is allowed', () => {
  // @ts-expect-error jsdom may lack matchMedia
  window.matchMedia = undefined;
  expect(prefersReducedMotion()).toBe(false);
});
