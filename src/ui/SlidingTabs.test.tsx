import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SlidingTabs } from './SlidingTabs';

const OPTS = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }] as const;

it('selects and reports a tab', async () => {
  const onChange = vi.fn();
  const { container } = render(<SlidingTabs label="Views" options={OPTS} value="a" onChange={onChange} />);
  expect(screen.getByRole('tablist', { name: 'Views' })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: 'A' })).toHaveAttribute('aria-selected', 'true');
  await userEvent.click(screen.getByRole('tab', { name: 'B' }));
  expect(onChange).toHaveBeenCalledWith('b');
  expect(container.querySelector('.slide-indicator')).not.toBeNull();
});
it('radiogroup mode', () => {
  render(<SlidingTabs label="Log view" role="radiogroup" options={OPTS} value="c" onChange={() => {}} />);
  expect(screen.getByRole('radiogroup', { name: 'Log view' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'C' })).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByRole('radio', { name: 'A' })).toHaveAttribute('aria-checked', 'false');
});

// A switch drawn while its tab page is hidden measures 0 wide; it must re-measure once it's shown.
it('re-measures the highlight when its size changes', () => {
  let fire: () => void = () => {};
  const observe = vi.fn();
  vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { fire = cb; } observe = observe; disconnect() {} });
  const { container } = render(<SlidingTabs label="Views" options={OPTS} value="a" onChange={() => {}} />);
  expect(observe).toHaveBeenCalled();
  const a = screen.getByRole('tab', { name: 'A' });
  Object.defineProperty(a, 'offsetWidth', { configurable: true, value: 120 });
  Object.defineProperty(a, 'offsetLeft', { configurable: true, value: 4 });
  act(() => fire());
  expect((container.querySelector('.slide-indicator') as HTMLElement).style.width).toBe('120px');
  vi.unstubAllGlobals();
});
