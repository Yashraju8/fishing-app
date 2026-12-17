import { render, screen, within } from '@testing-library/react';
import App from './App';

it('renders the app title for screen readers', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Fishing spots' })).toBeInTheDocument();
});

it('the Guides tab shows the guides', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Guides' }));
  expect(screen.getByRole('heading', { level: 2, name: 'Guides' })).toBeVisible();
  // No location and no map in tests: Nearby says so, and A–Z lists every fish.
  expect(await screen.findByText('Records near you aren’t available yet. A–Z lists every fish.')).toBeVisible();
  await userEvent.click(screen.getByRole('tab', { name: 'A–Z' }));
  expect(within(screen.getByRole('list', { name: 'Fish' })).getAllByRole('button')).toHaveLength(32);
  await userEvent.click(screen.getByRole('button', { name: /Getting started/ }));
  expect(screen.getByRole('heading', { level: 2, name: 'Getting started' })).toBeVisible();
});

// Phase 4: the catch log.
it('the Log tab shows My log', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { LogProvider } = await import('./log/LogContext');
  const { memoryStore } = await import('./log/store');
  const { offline } = await import('./log/testing');
  render(<LogProvider store={memoryStore()} fetchImpl={offline}><App /></LogProvider>);
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  expect(screen.getByRole('region', { name: 'My log' })).toBeVisible();
});
it('Log a fish with no trip and no location asks you to choose a spot', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { LogProvider } = await import('./log/LogContext');
  const { memoryStore } = await import('./log/store');
  const { offline } = await import('./log/testing');
  render(<LogProvider store={memoryStore()} fetchImpl={offline}><App /></LogProvider>);
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  await userEvent.click(screen.getByRole('button', { name: 'Log a fish' }));
  expect(await screen.findByText('Choose your spot on the map, then tap Start fishing.')).toBeInTheDocument();
});
it('Log a fish with no trip uses your location', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { LogProvider } = await import('./log/LogContext');
  const { memoryStore } = await import('./log/store');
  const { offline } = await import('./log/testing');
  const getCurrentPosition = vi.fn((ok: PositionCallback) => ok({ coords: { latitude: -34, longitude: 151 } } as GeolocationPosition));
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
  render(<LogProvider store={memoryStore()} fetchImpl={offline}><App /></LogProvider>);
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  await userEvent.click(screen.getByRole('button', { name: 'Log a fish' }));
  const sheet = await screen.findByRole('dialog', { name: 'Log a fish' });
  expect(sheet).toHaveTextContent('Unnamed place');
  Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true });
});

// Phase 6: the tab bar.
it('the tab bar replaces the stacked buttons', () => {
  render(<App />);
  const nav = screen.getByRole('navigation', { name: 'Main' });
  expect(within(nav).getAllByRole('button').map(b => b.textContent)).toEqual(['Map', 'Guides', 'Log']);
  expect(screen.queryByRole('button', { name: 'Getting started' })).toBeNull();
  for (const b of screen.getAllByRole('button', { name: 'Log' })) expect(nav).toContainElement(b);
});
it('a tab keeps its place', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { LogProvider } = await import('./log/LogContext');
  const { memoryStore } = await import('./log/store');
  const { offline } = await import('./log/testing');
  render(<LogProvider store={memoryStore()} fetchImpl={offline}><App /></LogProvider>);
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  await userEvent.click(screen.getByRole('radio', { name: 'My fish' }));
  const nav = screen.getByRole('navigation', { name: 'Main' });
  await userEvent.click(within(nav).getByRole('button', { name: 'Map' }));
  expect(screen.getByRole('region', { name: 'My log', hidden: true })).not.toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  expect(screen.getByRole('radio', { name: 'My fish' })).toBeChecked();
});
