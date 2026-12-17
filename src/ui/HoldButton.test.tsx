import { fireEvent, render, screen } from '@testing-library/react';
import { HoldButton } from './HoldButton';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup() {
  const onConfirm = vi.fn();
  render(<HoldButton onConfirm={onConfirm}>Hold to delete trip</HoldButton>);
  return { onConfirm, btn: screen.getByRole('button', { name: /Hold to delete trip/ }) };
}

it('confirms after a full hold', () => {
  const { onConfirm, btn } = setup();
  fireEvent.pointerDown(btn);
  vi.advanceTimersByTime(1000);
  expect(onConfirm).toHaveBeenCalledTimes(1);
});
it('letting go early does nothing', () => {
  const { onConfirm, btn } = setup();
  fireEvent.pointerDown(btn);
  vi.advanceTimersByTime(500);
  fireEvent.pointerUp(btn);
  vi.advanceTimersByTime(1000);
  expect(onConfirm).not.toHaveBeenCalled();
});
it('keyboard hold works', () => {
  const { onConfirm, btn } = setup();
  fireEvent.keyDown(btn, { key: 'Enter' });
  vi.advanceTimersByTime(400);
  fireEvent.keyUp(btn, { key: 'Enter' });
  vi.advanceTimersByTime(1000);
  expect(onConfirm).not.toHaveBeenCalled();
  fireEvent.keyDown(btn, { key: ' ' });
  vi.advanceTimersByTime(1000);
  expect(onConfirm).toHaveBeenCalledTimes(1);
});
it('still needs the full hold with Reduce Motion on', () => {
  window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  const { onConfirm, btn } = setup();
  fireEvent.pointerDown(btn);
  vi.advanceTimersByTime(500);
  expect(onConfirm).not.toHaveBeenCalled();
  vi.advanceTimersByTime(500);
  expect(onConfirm).toHaveBeenCalledTimes(1);
});
