import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckHereCard, MapControls, type MapControlsProps } from './MapControls';

function setup(over: Partial<MapControlsProps> = {}) {
  const props: MapControlsProps = {
    basemap: 'street', showDepth: false, satelliteAvailable: true,
    onBasemap: vi.fn(), onDepth: vi.fn(), onRecent: vi.fn(), onLocate: vi.fn(), ...over,
  };
  render(<MapControls {...props} />);
  return props;
}

it('opens the layers menu', async () => {
  setup();
  const layers = screen.getByRole('button', { name: 'Map layers' });
  expect(layers).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(layers);
  expect(layers).toHaveAttribute('aria-expanded', 'true');
  const menu = screen.getByRole('menu', { name: 'Map layers' });
  expect(menu).toBeInTheDocument();
  expect(screen.getByRole('menuitemradio', { name: 'Map' })).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByRole('menuitemradio', { name: 'Satellite' })).toHaveAttribute('aria-checked', 'false');
  expect(screen.getByRole('menuitemcheckbox', { name: 'Depth' })).toHaveAttribute('aria-checked', 'false');
});
it('choosing Satellite switches and closes', async () => {
  const p = setup();
  await userEvent.click(screen.getByRole('button', { name: 'Map layers' }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Satellite' }));
  expect(p.onBasemap).toHaveBeenCalledWith('satellite');
  expect(screen.queryByRole('menu')).toBeNull();
});
it('Depth toggles', async () => {
  const p = setup();
  await userEvent.click(screen.getByRole('button', { name: 'Map layers' }));
  await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Depth' }));
  expect(p.onDepth).toHaveBeenCalledWith(true);
});
it('Satellite is off without a key', async () => {
  const p = setup({ satelliteAvailable: false });
  await userEvent.click(screen.getByRole('button', { name: 'Map layers' }));
  const sat = screen.getByRole('menuitemradio', { name: 'Satellite' });
  expect(sat).toHaveAttribute('aria-disabled', 'true');
  await userEvent.click(sat);
  expect(p.onBasemap).not.toHaveBeenCalled();
});
it('Escape closes the menu', async () => {
  setup();
  await userEvent.click(screen.getByRole('button', { name: 'Map layers' }));
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('menu')).toBeNull();
});
it('Recent and My location call back', async () => {
  const p = setup();
  await userEvent.click(screen.getByRole('button', { name: 'Recent spots' }));
  await userEvent.click(screen.getByRole('button', { name: 'Show my location' }));
  expect(p.onRecent).toHaveBeenCalled();
  expect(p.onLocate).toHaveBeenCalled();
});
it('Check here card', async () => {
  const onCheck = vi.fn();
  render(<CheckHereCard onCheck={onCheck} />);
  expect(screen.getByText('Under the crosshair')).toBeInTheDocument();
  expect(screen.getByText('Zone, fish, tides and weather')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Check here' }));
  expect(onCheck).toHaveBeenCalled();
});
