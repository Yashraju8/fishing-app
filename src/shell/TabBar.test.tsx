import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TabBar } from './TabBar';

it('three labelled tabs', async () => {
  const onTab = vi.fn();
  render(<TabBar tab="map" onTab={onTab} />);
  const nav = screen.getByRole('navigation', { name: 'Main' });
  expect(within(nav).getAllByRole('button').map(b => b.textContent)).toEqual(['Map', 'Guides', 'Log']);
  expect(within(nav).getByRole('button', { name: 'Map' })).toHaveAttribute('aria-current', 'page');
  expect(within(nav).getByRole('button', { name: 'Guides' })).not.toHaveAttribute('aria-current');
  await userEvent.click(within(nav).getByRole('button', { name: 'Guides' }));
  expect(onTab).toHaveBeenCalledWith('guides');
});

// Phase 6.1: the tab bar tucks its labels away while you scroll down.
import { scrollDirection } from './TabBar';
it('scrollDirection: compact going down past 40 px, back going up or near the top', () => {
  expect(scrollDirection(100, 110, false)).toBe(true);
  expect(scrollDirection(100, 102, false)).toBe(false);
  expect(scrollDirection(100, 102, true)).toBe(true);
  expect(scrollDirection(110, 100, true)).toBe(false);
  expect(scrollDirection(10, 30, false)).toBe(false);
  expect(scrollDirection(60, 20, true)).toBe(false);
});
it('a compact tab bar says so', () => {
  render(<TabBar tab="guides" onTab={() => {}} compact />);
  expect(screen.getByRole('navigation', { name: 'Main' })).toHaveClass('compact');
});
