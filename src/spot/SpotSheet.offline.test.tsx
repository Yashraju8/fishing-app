import { render, screen, waitFor } from '@testing-library/react';
import { loadRecent } from '../offline/recent';
import { SpotSheet } from './SpotSheet';
import { cond, spot } from './testing';

const COND = cond();
// Conditions in the fixtures start at 8 am on 27 Nov 2026; the sheet reads the clock for "now".
beforeEach(() => { vi.setSystemTime(new Date((1_795_726_800 + 1200) * 1000)); });
afterEach(() => { vi.useRealTimers(); });

beforeEach(() => localStorage.clear());

it('SpotSheet shows saved conditions when offline', async () => {
  render(<SpotSheet place={spot({})} loadConditions={async () => { throw new Error('offline'); }} saved={{ conditions: COND, savedAt: 1_795_726_800_000 }} onClose={() => {}} />);
  expect(await screen.findByText(/^Saved /)).toBeInTheDocument();
  expect(screen.getByText('Saved 8:00 am · Fri 27 Nov')).toBeInTheDocument();
  expect(screen.getByText('Modelled tide, not for navigation')).toBeInTheDocument();
  expect(screen.queryByText("Couldn't load conditions. Check your signal and try again.")).toBeNull();
});
it('SpotSheet saves conditions after a successful load', async () => {
  render(<SpotSheet place={spot({ id: 'n99' })} loadConditions={async () => COND} onClose={() => {}} />);
  await waitFor(() => expect(loadRecent().map(e => (e.place as any).spot.id)).toEqual(['n99']));
});

it('a saved forecast that has run out says so', async () => {
  vi.setSystemTime(new Date((1_795_726_800 + 3 * 86_400) * 1000));
  render(<SpotSheet place={spot({})} loadConditions={async () => { throw new Error('offline'); }} saved={{ conditions: COND, savedAt: 1_795_726_800_000 }} onClose={() => {}} />);
  expect(await screen.findByText('This saved forecast has run out. Connect to update it.')).toBeInTheDocument();
});
