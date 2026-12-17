import { fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { useEdgeSwipe } from './useEdgeSwipe';

function Page({ onBack }: { onBack(dx: number): void }) {
  const ref = useRef<HTMLElement>(null);
  useEdgeSwipe(ref, onBack);
  return <aside ref={ref} aria-label="Page">page</aside>;
}
const box = { x: 0, y: 0, left: 0, top: 0, width: 390, height: 844, right: 390, bottom: 844, toJSON() {} } as DOMRect;
let clock = 0;
beforeEach(() => {
  clock = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box);
});
afterEach(() => vi.restoreAllMocks());

function swipe(el: HTMLElement, from: number, to: number, ms: number) {
  fireEvent.pointerDown(el, { clientX: from, clientY: 400, pointerId: 1 });
  clock += ms / 2;
  fireEvent.pointerMove(el, { clientX: (from + to) / 2, clientY: 402, pointerId: 1 });
  fireEvent.pointerMove(el, { clientX: to, clientY: 404, pointerId: 1 });
  clock += ms / 2;
  fireEvent.pointerUp(el, { clientX: to, clientY: 404, pointerId: 1 });
}

it('a swipe from the edge past a third of the page goes back', () => {
  const onBack = vi.fn();
  render(<Page onBack={onBack} />);
  swipe(screen.getByRole('complementary', { name: 'Page' }), 10, 200, 500);
  expect(onBack).toHaveBeenCalledWith(190);
});
it('the page follows the finger while swiping', () => {
  render(<Page onBack={() => {}} />);
  const el = screen.getByRole('complementary', { name: 'Page' });
  fireEvent.pointerDown(el, { clientX: 8, clientY: 400, pointerId: 1 });
  fireEvent.pointerMove(el, { clientX: 98, clientY: 400, pointerId: 1 });
  expect(el.style.transform).toBe('translateX(90px)');
  expect(el).toHaveClass('swiping');
});
it('a short swipe springs back', () => {
  const onBack = vi.fn();
  render(<Page onBack={onBack} />);
  const el = screen.getByRole('complementary', { name: 'Page' });
  swipe(el, 10, 60, 500);
  expect(onBack).not.toHaveBeenCalled();
  expect(el.style.transform).toBe('');
  expect(el).not.toHaveClass('swiping');
});
it('a quick flick goes back', () => {
  const onBack = vi.fn();
  render(<Page onBack={onBack} />);
  swipe(screen.getByRole('complementary', { name: 'Page' }), 10, 70, 60);
  expect(onBack).toHaveBeenCalledWith(60);
});
it('a swipe that starts away from the edge does nothing', () => {
  const onBack = vi.fn();
  render(<Page onBack={onBack} />);
  const el = screen.getByRole('complementary', { name: 'Page' });
  swipe(el, 60, 330, 500);
  expect(onBack).not.toHaveBeenCalled();
  expect(el.style.transform).toBe('');
});
it('an up-and-down drag from the edge is a scroll, not a swipe', () => {
  const onBack = vi.fn();
  render(<Page onBack={onBack} />);
  const el = screen.getByRole('complementary', { name: 'Page' });
  fireEvent.pointerDown(el, { clientX: 10, clientY: 400, pointerId: 1 });
  fireEvent.pointerMove(el, { clientX: 14, clientY: 300, pointerId: 1 });
  fireEvent.pointerMove(el, { clientX: 200, clientY: 200, pointerId: 1 });
  fireEvent.pointerUp(el, { clientX: 200, clientY: 200, pointerId: 1 });
  expect(onBack).not.toHaveBeenCalled();
});
