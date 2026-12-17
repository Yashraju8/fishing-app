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
