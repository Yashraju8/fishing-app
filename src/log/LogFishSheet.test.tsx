import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LogFishSheet } from './LogFishSheet';
import { LogProvider } from './LogContext';
import { memoryStore, type LogStore } from './store';
import { offline, T } from './testing';
import type { Place } from './types';
import { NSW_FRESH_LIMITS_URL } from '../species/limits';

const A: Place = { name: 'Wallys Wharf', spotId: 's1', lat: -34.05, lon: 151.1 };
let store: LogStore;
async function show() {
  store = memoryStore();
  render(<LogProvider store={store} fetchImpl={offline} clock={() => T}><LogFishSheet place={A} onClose={() => {}} /></LogProvider>);
  await screen.findByRole('dialog', { name: 'Log a fish' });
}
const pick = (label: string) => userEvent.selectOptions(screen.getByLabelText('Fish'), label);

it('saving an undersize kept flathead says it must go back, with the limits link', async () => {
  await show();
  await pick('Dusky flathead');
  await userEvent.type(screen.getByLabelText('Length (cm)'), '30');
  await userEvent.click(screen.getByRole('radio', { name: 'Kept' }));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  const status = await screen.findByRole('status');
  expect(within(status).getByText('Under the 36 cm legal length. It must go back.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official NSW limits' })).toHaveAttribute('href', expect.stringContaining('dpi.nsw.gov.au'));
});
it('the length field shows the legal length', async () => {
  await show();
  await pick('Dusky flathead');
  expect(screen.getByText('Legal length 36–70 cm')).toBeInTheDocument();
});
it('Other reveals a name field and saves the typed name', async () => {
  await show();
  await pick('Other…');
  await userEvent.type(screen.getByLabelText('Fish name'), 'Old wife');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByRole('status');
  const { catches } = await store.load();
  expect(catches[0]).toMatchObject({ species: 'other', otherName: 'Old wife' });
});
it('crab asks for shell width', async () => {
  await show();
  await pick('Blue swimmer crab');
  expect(screen.getByLabelText('Shell width (cm)')).toBeInTheDocument();
});
it('guide baits come first', async () => {
  await show();
  await pick('Dusky flathead');
  const baits = within(screen.getByRole('radiogroup', { name: 'Bait' })).getAllByRole('radio').map(r => r.getAttribute('aria-label') ?? r.textContent);
  expect(baits.slice(0, 3)).toEqual(['Whitebait', 'Peeled prawn', 'Live poddy mullet']);
  expect(baits).toContain('Lure');
});
it('unmeasured fish save with no length, released by default', async () => {
  await show();
  await pick('Tailor');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByRole('status');
  await waitFor(async () => expect((await store.load()).catches[0]).toMatchObject({ species: 'tailor', lengthCm: null, kept: false }));
});
it('Save waits until a fish is chosen', async () => {
  await show();
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
});

// Phase 5: pests start on Kept; fish grouped by water; the fish's own limits page.
it('a pest fish starts on Kept, until Yash picks Kept or Released himself', async () => {
  await show();
  await pick('Carp');
  expect(screen.getByRole('radio', { name: 'Kept' })).toBeChecked();
  await userEvent.click(screen.getByRole('radio', { name: 'Released' }));
  await pick('Redfin');
  expect(screen.getByRole('radio', { name: 'Released' })).toBeChecked();
});
it('a non-pest fish still starts on Released', async () => {
  await show();
  await pick('Golden perch');
  expect(screen.getByRole('radio', { name: 'Released' })).toBeChecked();
});
it('the fish picker groups fish by water', async () => {
  await show();
  const salt = screen.getByRole('group', { name: 'Saltwater fish' });
  const fresh = screen.getByRole('group', { name: 'Freshwater fish' });
  expect(within(fresh).getByRole('option', { name: 'Murray cod' })).toBeInTheDocument();
  expect(within(salt).getByRole('option', { name: 'Mahi mahi' })).toBeInTheDocument();
  expect(within(salt).queryByRole('option', { name: 'Carp' })).toBeNull();
});
it('a released carp gives NSW’s advice with the freshwater limits link', async () => {
  await show();
  await pick('Carp');
  await userEvent.click(screen.getByRole('radio', { name: 'Released' }));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  const status = await screen.findByRole('status');
  expect(within(status).getByText('Carp are pests. NSW asks you not to put them back: kill it humanely straight away.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official NSW freshwater limits' })).toHaveAttribute('href', NSW_FRESH_LIMITS_URL);
});

// Phase 6: search, live weight, length check, pinned Save and a tick.
it('search sets the fish', async () => {
  await show();
  await userEvent.type(screen.getByRole('searchbox', { name: 'Find a fish' }), 'flatty');
  await userEvent.click(screen.getByRole('button', { name: 'Dusky flathead' }));
  expect(screen.getByLabelText('Fish')).toHaveValue('dflat');
});
it('weight updates as you type', async () => {
  await show();
  await pick('Yellowfin bream');
  await userEvent.type(screen.getByLabelText('Length (cm)'), '30');
  expect(screen.getByLabelText(/^≈ /)).toHaveClass('rolling');
});
it('0 cm is flagged', async () => {
  await show();
  await pick('Yellowfin bream');
  await userEvent.type(screen.getByLabelText('Length (cm)'), '0');
  expect(screen.getByRole('status')).toHaveTextContent('Check the length: 0 cm.');
});
it('Save is in the pinned bar', async () => {
  await show();
  expect(screen.getByRole('button', { name: 'Save' }).closest('.save-bar')).not.toBeNull();
});
it('a tick shows when it saves', async () => {
  await show();
  await pick('Yellowfin bream');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByRole('img', { name: 'Saved' })).toBeInTheDocument();
});

// Phase 6.1: a burst of scales on a new PB.
it('a first PB bursts; a smaller fish after it doesn’t', async () => {
  await show();
  await pick('Yellowfin bream');
  await userEvent.type(screen.getByLabelText('Length (cm)'), '30');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByText('First PB: 30 cm');
  expect(document.querySelectorAll('.burst .burst-bit')).toHaveLength(18);
  await userEvent.click(screen.getByRole('button', { name: 'Log another' }));
  await userEvent.type(screen.getByLabelText('Length (cm)'), '20');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByRole('img', { name: 'Saved' });
  expect(document.querySelector('.burst')).toBeNull();
});
it('with Reduce Motion a PB doesn’t burst', async () => {
  const real = window.matchMedia;
  window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  try {
    await show();
    await pick('Yellowfin bream');
    await userEvent.type(screen.getByLabelText('Length (cm)'), '30');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('First PB: 30 cm');
    expect(document.querySelector('.burst')).toBeNull();
  } finally { window.matchMedia = real; }
});
