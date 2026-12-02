import { render, screen } from '@testing-library/react';
import App from './App';

it('renders the app title for screen readers', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Fishing spots' })).toBeInTheDocument();
});

it('Getting started button opens the start screen', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Getting started' }));
  expect(screen.getByRole('heading', { name: 'Getting started' })).toBeInTheDocument();
});

// Phase 4: the catch log.
it('Log button opens My log', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { LogProvider } = await import('./log/LogContext');
  const { memoryStore } = await import('./log/store');
  const { offline } = await import('./log/testing');
  render(<LogProvider store={memoryStore()} fetchImpl={offline}><App /></LogProvider>);
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  expect(screen.getByRole('dialog', { name: 'My log' })).toBeInTheDocument();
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
