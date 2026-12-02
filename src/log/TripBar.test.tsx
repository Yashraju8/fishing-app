import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SelectedPlace } from '../shared/types';
import { LogProvider } from './LogContext';
import { memoryStore } from './store';
import { fish, offline, T, trip } from './testing';
import { TripBar } from './TripBar';
import type { LogData } from './types';

const place: SelectedPlace = { kind: 'spot', lat: -34.05, lon: 151.1, spot: { id: 's1', type: 'jetty', zone: 'none', name: 'Wallys Wharf' } };
const show = (initial?: LogData, clock = () => T) =>
  render(<LogProvider store={memoryStore(initial)} fetchImpl={offline} clock={clock}><TripBar place={place} /></LogProvider>);

it('Start fishing starts a trip here', async () => {
  show();
  await userEvent.click(await screen.findByRole('button', { name: 'Start fishing' }));
  expect(await screen.findByText('Fishing here since 6:00 am · 0 fish')).toBeInTheDocument();
});
it('an open trip shows since-time, fish count, Log a fish and Done', async () => {
  show({ trips: [trip()], catches: [fish({ id: 'a' }), fish({ id: 'b' })] }, () => T + 3600);
  expect(await screen.findByText('Fishing here since 6:00 am · 2 fish')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Log a fish' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(await screen.findByRole('button', { name: 'Start fishing' })).toBeInTheDocument();
});
it('with no trip you can still log a fish straight away', async () => {
  show();
  await userEvent.click(await screen.findByRole('button', { name: 'Log a fish' }));
  expect(screen.getByRole('dialog', { name: 'Log a fish' })).toBeInTheDocument();
});
it('a trip open somewhere else still offers Start fishing here', async () => {
  show({ trips: [trip({ place: { name: 'Lilli Pilli', spotId: 's2', lat: -34.07, lon: 151.12 } })], catches: [] });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Start fishing' })).toBeInTheDocument());
  expect(screen.getByText('You’re fishing at Lilli Pilli. Starting here ends that trip.')).toBeInTheDocument();
});
it('the log form opens over the whole app, not inside the spot sheet', async () => {
  show();
  await userEvent.click(await screen.findByRole('button', { name: 'Log a fish' }));
  expect(screen.getByRole('dialog', { name: 'Log a fish' }).closest('.trip-bar')).toBeNull();
});
