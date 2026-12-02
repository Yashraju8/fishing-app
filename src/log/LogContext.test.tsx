import { act, render, waitFor } from '@testing-library/react';
import { LogProvider, useLog, type LogApi } from './LogContext';
import { memoryStore } from './store';
import { fakeOpenMeteo, fish, offline, T, trip } from './testing';
import type { LogData, Place } from './types';

const A: Place = { name: 'Wallys Wharf', spotId: 's1', lat: -34.05, lon: 151.1 };
const B: Place = { name: 'Lilli Pilli', spotId: 's2', lat: -34.07, lon: 151.12 };

async function setup(initial?: LogData, fetchImpl: typeof fetch = offline, clock = () => T) {
  const store = memoryStore(initial);
  let api!: LogApi;
  function Probe() { api = useLog(); return null; }
  render(<LogProvider store={store} fetchImpl={fetchImpl} clock={clock}><Probe /></LogProvider>);
  await waitFor(() => expect(api.ready).toBe(true));
  return { store, api: () => api };
}

it('logging a fish with no trip starts one at that place', async () => {
  const { api } = await setup();
  await act(() => api().logCatch({ species: 'dflat', lengthCm: 41, kept: true, bait: 'prawn' }, A, T + 60));
  expect(api().data.trips).toHaveLength(1);
  expect(api().data.trips[0]).toMatchObject({ place: A, start: T + 60, end: null });
  expect(api().data.catches[0]).toMatchObject({ tripId: api().data.trips[0].id, at: T + 60, lengthCm: 41 });
});
it('logging returns the save messages', async () => {
  const { api } = await setup();
  let msgs: string[] = [];
  await act(async () => { msgs = await api().logCatch({ species: 'dflat', lengthCm: 30, kept: true, bait: 'prawn' }, A, T); });
  expect(msgs[0]).toBe('Under the 36 cm legal length. It must go back.');
});
it('starting at another spot ends the open trip', async () => {
  const { api } = await setup();
  await act(() => api().startTrip(A, T));
  await act(() => api().startTrip(B, T + 600));
  const a = api().data.trips.find(t => t.place.spotId === 's1')!;
  expect(a.end).toBe(T + 600);
  expect(api().openTrip(T + 700)?.place.spotId).toBe('s2');
});
it('a trip idle for 3 hours is closed on load', async () => {
  const { api, store } = await setup({ trips: [trip()], catches: [fish({ at: T + 600 })] }, offline, () => T + 4 * 3600);
  expect(api().data.trips[0].end).toBe(T + 600);
  expect((await store.load()).trips[0].end).toBe(T + 600);
});
it('deleting a trip removes its fish', async () => {
  const { api, store } = await setup({ trips: [trip()], catches: [fish()] });
  await act(() => api().deleteTrip('t1'));
  expect(api().data).toEqual({ trips: [], catches: [] });
  expect((await store.load()).catches[0].deleted).toBe(true);
});
it('conditions fill in when the online event fires', async () => {
  let online = false;
  const good = fakeOpenMeteo();
  const flaky = ((u: string) => (online ? good(u) : offline(u))) as unknown as typeof fetch;
  const { api } = await setup(undefined, flaky);
  await act(() => api().logCatch({ species: 'dflat', lengthCm: 41, kept: false, bait: 'prawn' }, A, T));
  expect(api().data.catches[0].conditions.weather).toBeNull();
  online = true;
  await act(async () => { window.dispatchEvent(new Event('online')); });
  await waitFor(() => expect(api().data.catches[0].conditions.weather?.windKmh).toBe(12));
});
it('outside a provider the log is empty', () => {
  let api!: LogApi;
  function Probe() { api = useLog(); return null; }
  render(<Probe />);
  expect(api.data).toEqual({ trips: [], catches: [] });
  expect(api.ready).toBe(false);
});
it('a store that fails to open leaves the log unavailable without crashing', async () => {
  const broken = { load: () => Promise.reject(new Error('blocked')), putTrip: async () => {}, putCatch: async () => {} };
  let api!: LogApi;
  function Probe() { api = useLog(); return null; }
  render(<LogProvider store={broken} fetchImpl={offline}><Probe /></LogProvider>);
  await act(async () => { await new Promise(r => setTimeout(r, 20)); });
  expect(api.ready).toBe(false);
});
