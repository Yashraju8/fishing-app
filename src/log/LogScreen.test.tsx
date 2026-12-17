import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LogProvider } from './LogContext';
import { LogScreen } from './LogScreen';
import { memoryStore } from './store';
import { fish, offline, snap, T, trip } from './testing';
import type { LogData } from './types';
import { NSW_FRESH_LIMITS_URL, NSW_LIMITS_URL } from '../species/limits';

const H = 3600;
const rising = { tide: 'rising' as const, tideM: 1, windKmh: 12, windDirDeg: 45, seaTempC: 21, weatherCode: 1 };
const falling = { ...rising, tide: 'falling' as const };

async function show(initial: LogData, props: { onOpenCard?: (k: string) => void } = {}) {
  render(
    <LogProvider store={memoryStore(initial)} fetchImpl={offline} clock={() => T + 3 * H}>
      <LogScreen onOpenCard={props.onOpenCard ?? (() => {})} onLogFish={() => {}} />
    </LogProvider>,
  );
  await screen.findByRole('region', { name: 'My log' });
}
const tab = (name: string) => userEvent.click(screen.getByRole('radio', { name }));

it('trips show place, day, times, conditions and fish', async () => {
  await show({ trips: [trip({ end: T + 2.5 * H, startConditions: snap(T, { weather: rising }) })], catches: [fish()] });
  expect(await screen.findByText('Wallys Wharf · Sun 6 Dec · 6:00–8:30 am')).toBeInTheDocument();
  expect(screen.getByText('Rising tide · 12 km/h NE · Full moon')).toBeInTheDocument();
  expect(screen.getByText('Dusky flathead 41 cm (≈ 440 g) kept')).toBeInTheDocument();
});
it('a blank trip says No fish', async () => {
  await show({ trips: [trip({ end: T + H })], catches: [] });
  expect(await screen.findByText('No fish')).toBeInTheDocument();
});
it('a trip can be renamed and a fish deleted', async () => {
  await show({ trips: [trip({ end: T + H })], catches: [fish()] });
  await userEvent.click(await screen.findByRole('button', { name: 'Rename' }));
  const box = screen.getByRole('textbox', { name: 'Place name' });
  await userEvent.clear(box);
  await userEvent.type(box, 'Home wharf');
  await userEvent.click(screen.getByRole('button', { name: 'Save name' }));
  expect(await screen.findByText(/^Home wharf · /)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'More for Dusky flathead 41 cm' }));
  await userEvent.click(screen.getByRole('button', { name: 'Delete Dusky flathead 41 cm' }));
  await waitFor(() => expect(screen.queryByText('Dusky flathead 41 cm (≈ 440 g) kept')).toBeNull());
});
it('Edit opens the fish in the form', async () => {
  await show({ trips: [trip({ end: T + H })], catches: [fish()] });
  await userEvent.click(await screen.findByRole('button', { name: 'More for Dusky flathead 41 cm' }));
  await userEvent.click(screen.getByRole('button', { name: 'Edit Dusky flathead 41 cm' }));
  expect(screen.getByRole('dialog', { name: 'Edit fish' })).toBeInTheDocument();
  expect(screen.getByLabelText('Length (cm)')).toHaveValue(41);
});
it('My fish shows each PB with its weight, and every length with undersize notes', async () => {
  const onOpenCard = vi.fn();
  await show({ trips: [trip({ end: T + H })], catches: [fish({ id: 'a', lengthCm: 52, kept: false }), fish({ id: 'b', lengthCm: 30, at: T + 600 })] }, { onOpenCard });
  await tab('My fish');
  expect(screen.getByText('PB 52 cm · Wallys Wharf · 6 Dec · released · ≈ 920 g')).toBeInTheDocument();
  expect(screen.getByText('30 cm · Wallys Wharf · 6 Dec · kept · ≈ 170 g · under 36 cm')).toBeInTheDocument();
  expect(screen.getByText('52 cm · Wallys Wharf · 6 Dec · released · ≈ 920 g')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Dusky flathead · 2 caught' }));
  expect(onOpenCard).toHaveBeenCalledWith('dflat');
});
it('Today shows kept fish against the bag, with the limits link', async () => {
  await show({ trips: [trip()], catches: [1, 2, 3].map(i => fish({ id: `b${i}`, species: 'bsflat' }))});
  await tab('Today');
  const tile = screen.getByRole('listitem', { name: 'Flathead (not dusky) 3 of 10' });
  expect(within(tile).getByLabelText('3')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official NSW limits' })).toBeInTheDocument();
});
it('Today with nothing kept says so', async () => {
  await show({ trips: [], catches: [] });
  await tab('Today');
  expect(screen.getByText('No fish kept today')).toBeInTheDocument();
});
it('What’s working lists tides, times, baits and spots after 3 catches', async () => {
  const c = [
    fish({ id: 'a', conditions: snap(T, { weather: rising }) }),
    fish({ id: 'b', conditions: snap(T, { weather: rising }) }),
    fish({ id: 'c', bait: 'lure', conditions: snap(T, { weather: falling, timeOfDay: 'dusk' }) }),
  ];
  await show({ trips: [trip({ end: T + H })], catches: c });
  await tab('What’s working');
  const section = screen.getByRole('region', { name: 'Dusky flathead' });
  expect(within(section).getByText('Tide: rising 2, falling 1')).toBeInTheDocument();
  expect(within(section).getByText('Time: dawn 2, dusk 1')).toBeInTheDocument();
  expect(within(section).getByText('Bait: Peeled prawn 2, Lure 1')).toBeInTheDocument();
  expect(within(section).getByText('Spot: Wallys Wharf 3')).toBeInTheDocument();
  expect(screen.getByText('Wallys Wharf: 1 of 1 trips with fish')).toBeInTheDocument();
});
it('What’s working before 3 catches explains itself', async () => {
  await show({ trips: [trip({ end: T + H })], catches: [fish()] });
  await tab('What’s working');
  expect(screen.getByText('Log 3 of a fish to see what’s working for it.')).toBeInTheDocument();
});

// Backup and restore.
it('restoring the same file twice adds nothing the second time', async () => {
  const { backupFile } = await import('./backup');
  await show({ trips: [], catches: [] });
  const file = backupFile({ trips: [trip({ end: T + H })], catches: [fish()] }, T);
  const input = screen.getByLabelText('Restore from a backup file');
  await userEvent.upload(input, file);
  expect(await screen.findByText('Restored: 1 trips and 1 fish added or updated.')).toBeInTheDocument();
  await userEvent.upload(input, file);
  expect(await screen.findByText('Restored: 0 trips and 0 fish added or updated.')).toBeInTheDocument();
});
it('a wrong file says so', async () => {
  await show({ trips: [], catches: [] });
  await userEvent.upload(screen.getByLabelText('Restore from a backup file'), new File(['hello'], 'notes.json', { type: 'application/json' }));
  expect(await screen.findByText('This isn’t a catch log backup.')).toBeInTheDocument();
});
it('Back up saves the file and remembers when', async () => {
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  await show({ trips: [trip({ end: T + H })], catches: [fish()] });
  await userEvent.click(screen.getByRole('button', { name: 'Back up' }));
  expect(await screen.findByText('Backup saved. Keep it in Files or iCloud Drive.')).toBeInTheDocument();
  expect(localStorage.getItem('fishing.log.backup.v1')).not.toBeNull();
});
it('the reminder shows when a backup is due', async () => {
  localStorage.removeItem('fishing.log.backup.v1');
  await show({ trips: [trip({ start: T - 20 * 86_400, end: T - 20 * 86_400 + H })], catches: [] });
  expect(screen.getByText('Back up your log: it only lives on this phone.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Back up now' })).toBeInTheDocument();
});

// Phase 5: one limits link per kind of water among today's fish.
it('Today with only freshwater fish links the freshwater page', async () => {
  await show({ trips: [trip()], catches: [fish({ id: 'g', species: 'gperch', lengthCm: 40 })] });
  await tab('Today');
  expect(screen.getByRole('listitem', { name: 'Golden perch 1 of 5' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official NSW freshwater limits' })).toHaveAttribute('href', NSW_FRESH_LIMITS_URL);
  expect(screen.queryByRole('link', { name: 'Official NSW limits' })).toBeNull();
});
it('Today with salt and fresh fish links both pages', async () => {
  await show({ trips: [trip()], catches: [fish({ id: 'g', species: 'gperch', lengthCm: 40 }), fish({ id: 'f' })] });
  await tab('Today');
  expect(screen.getByRole('link', { name: 'Official NSW freshwater limits' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official NSW limits' })).toHaveAttribute('href', NSW_LIMITS_URL);
});

// Phase 6: swipe rows, a fold-away delete, hold to delete a trip, rolling counts.
const flushStore = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });
it('a deleted catch folds away then goes', async () => {
  await show({ trips: [trip({ end: T + H })], catches: [fish()] });
  fireEvent.click(await screen.findByRole('button', { name: 'More for Dusky flathead 41 cm' }));
  vi.useFakeTimers();
  try {
    fireEvent.click(screen.getByRole('button', { name: 'Delete Dusky flathead 41 cm' }));
    const li = screen.getByText('Dusky flathead 41 cm (≈ 440 g) kept').closest('li')!;
    expect(li).toHaveClass('leaving');
    await flushStore();
    expect(screen.getByText('Dusky flathead 41 cm (≈ 440 g) kept')).toBeInTheDocument();
    await act(async () => { vi.advanceTimersByTime(220); });
    await flushStore();
  } finally { vi.useRealTimers(); }
  await waitFor(() => expect(screen.queryByText('Dusky flathead 41 cm (≈ 440 g) kept')).toBeNull());
});
it('with Reduce Motion a deleted catch goes at once', async () => {
  const real = window.matchMedia;
  window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  try {
    await show({ trips: [trip({ end: T + H })], catches: [fish()] });
    fireEvent.click(await screen.findByRole('button', { name: 'More for Dusky flathead 41 cm' }));
    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Delete Dusky flathead 41 cm' }));
      await flushStore();
    } finally { vi.useRealTimers(); }
    await waitFor(() => expect(screen.queryByText('Dusky flathead 41 cm (≈ 440 g) kept')).toBeNull(), { timeout: 100 });
  } finally { window.matchMedia = real; }
});
it('Delete trip needs a hold', async () => {
  await show({ trips: [trip({ end: T + H })], catches: [fish()] });
  const hold = await screen.findByRole('button', { name: 'Hold to delete trip' });
  expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();
  vi.useFakeTimers();
  try {
    fireEvent.pointerDown(hold);
    await act(async () => { vi.advanceTimersByTime(500); });
    fireEvent.pointerUp(hold);
    await flushStore();
    expect(screen.getByText(/^Wallys Wharf · /)).toBeInTheDocument();
    fireEvent.pointerDown(hold);
    await act(async () => { vi.advanceTimersByTime(1000); });
    await flushStore();
  } finally { vi.useRealTimers(); }
  await waitFor(() => expect(screen.queryByText(/^Wallys Wharf · /)).toBeNull());
});
it('Today counts roll', async () => {
  await show({ trips: [trip()], catches: [fish({ id: 'g', species: 'gperch', lengthCm: 40 })] });
  await tab('Today');
  const tile = screen.getByRole('listitem', { name: 'Golden perch 1 of 5' });
  expect(within(tile).getByLabelText('1')).toHaveClass('rolling');
  expect(within(tile).getByText('of 5')).toBeInTheDocument();
});
it('My fish rolls the PB length', async () => {
  await show({ trips: [trip({ end: T + H })], catches: [fish({ lengthCm: 52, kept: false })] });
  await tab('My fish');
  expect(screen.getByLabelText('52 cm')).toHaveClass('rolling');
  const shown = screen.getByLabelText('52 cm').parentElement!.textContent!;
  expect(shown.match(/PB/g)).toHaveLength(1);
  expect(shown.replace(/\s/g, ' ')).toMatch(/ cm · Wallys Wharf · 6 Dec · released/);
  expect(screen.getByText('PB 52 cm · Wallys Wharf · 6 Dec · released · ≈ 920 g')).toBeInTheDocument();
});
it('a catch deleted just before switching views is still deleted', async () => {
  await show({ trips: [trip({ end: T + H })], catches: [fish()] });
  fireEvent.click(await screen.findByRole('button', { name: 'More for Dusky flathead 41 cm' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete Dusky flathead 41 cm' }));
  fireEvent.click(screen.getByRole('radio', { name: 'My fish' }));
  fireEvent.click(screen.getByRole('radio', { name: 'Trips' }));
  await waitFor(() => expect(screen.queryByText('Dusky flathead 41 cm (≈ 440 g) kept')).toBeNull());
  await waitFor(() => expect(screen.getByText('No fish')).toBeInTheDocument());
});
it('My log collapses into a slim bar as you scroll', async () => {
  const { fireIO, installIO, removeIO } = await import('../test/io');
  installIO();
  try {
    await show({ trips: [], catches: [] });
    const bar = document.querySelector('.log-page .mini-bar')!;
    expect(bar).toHaveTextContent('My log');
    act(() => fireIO(false));
    expect(bar).toHaveClass('show');
  } finally { removeIO(); }
});
