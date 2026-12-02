import { render, screen } from '@testing-library/react';
import { CardScreen } from './CardScreen';
import { NSW_LIMITS_URL } from './limits';

const fresh = new Date('2026-12-01T10:00:00+11:00');

it('card shows limits with checked date and official link', () => {
  render(<CardScreen speciesKey="swhiting" now={fresh} onClose={() => {}} />);
  expect(screen.getByText(/^Legal length \d+ cm · Bag \d+/)).toBeInTheDocument();
  expect(screen.getByText(/^Last checked \d{1,2} [A-Z][a-z]{2} 2026$/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official NSW limits' })).toHaveAttribute('href', NSW_LIMITS_URL);
  expect(screen.queryByText(/over 6 months ago/)).toBeNull();
});

it('card warns when limits are over 6 months old', () => {
  render(<CardScreen speciesKey="swhiting" now={new Date('2027-06-01T10:00:00+10:00')} onClose={() => {}} />);
  expect(screen.getByText(/^NSW limits last checked \d{1,2} [A-Z][a-z]{2} 2026, over 6 months ago\. Check the official page\.$/)).toBeInTheDocument();
});

it('card puts bait before lure, in the set order', () => {
  render(<CardScreen speciesKey="ybream" now={fresh} onClose={() => {}} />);
  const headings = screen.getAllByRole('heading').map(h => h.textContent);
  const order = ['Yellowfin bream', 'Best time', 'Where to find it', 'Bait rig', 'Try a lure', 'Sources'];
  expect(order.map(h => headings.indexOf(h))).toEqual([...order.map(h => headings.indexOf(h))].sort((a, b) => a - b));
  expect(order.every(h => headings.includes(h))).toBe(true);
});

it('card lists rig steps in order and links FishSmart under the sources', () => {
  render(<CardScreen speciesKey="dflat" now={fresh} onClose={() => {}} />);
  expect(screen.getAllByRole('listitem').some(li => /uni knot/.test(li.textContent ?? ''))).toBe(true);
  expect(screen.getByRole('link', { name: /FishSmart/ })).toHaveAttribute('href', 'https://www.dpi.nsw.gov.au/fishing/recreational/resources/fishsmart-app');
});

it('card shows a limit note when there is one', () => {
  render(<CardScreen speciesKey="dflat" now={fresh} onClose={() => {}} />);
  expect(screen.getByText('Release any dusky flathead over 70 cm.')).toBeInTheDocument();
});

// Phase 3: photos.
it('card shows the hero photo with its credit and licence', () => {
  render(<CardScreen speciesKey="ybream" now={fresh} onClose={() => {}} />);
  expect(screen.getByRole('img', { name: 'Yellowfin bream' })).toHaveAttribute('src', expect.stringContaining('photos/ybream.webp'));
  const credit = screen.getByRole('link', { name: 'Photo: Mark McGrouther, Australian Museum · CC BY 3.0 au' });
  expect(credit).toHaveAttribute('href', expect.stringMatching(/^https:\/\/commons\.wikimedia\.org\//));
});
it('bait rig shows the bait photos', () => {
  render(<CardScreen speciesKey="dflat" now={fresh} onClose={() => {}} />);
  for (const name of ['Whitebait', 'Peeled prawn', 'Live poddy mullet']) expect(screen.getByRole('img', { name })).toBeInTheDocument();
});

// Phase 3.1: optional guide parts.
it('kingfish shows the Outfit row, tailor has none', () => {
  const { unmount } = render(<CardScreen speciesKey="king" now={fresh} onClose={() => {}} />);
  expect(screen.getByText('Outfit')).toBeInTheDocument();
  expect(screen.getByText(/\$100–240/)).toBeInTheDocument();
  unmount();
  render(<CardScreen speciesKey="tailor" now={fresh} onClose={() => {}} />);
  expect(screen.queryByText('Outfit')).toBeNull();
});
it('rock blackfish shows the Caution box, tailor has none', () => {
  const { unmount } = render(<CardScreen speciesKey="drummer" now={fresh} onClose={() => {}} />);
  expect(screen.getByRole('note', { name: 'Caution' })).toHaveTextContent(/lifejacket/);
  unmount();
  render(<CardScreen speciesKey="tailor" now={fresh} onClose={() => {}} />);
  expect(screen.queryByRole('note')).toBeNull();
});

// Phase 4: your PB on the guide.
it('CardScreen shows your PB only when you have one', async () => {
  const { LogProvider } = await import('../log/LogContext');
  const { memoryStore } = await import('../log/store');
  const { fish, offline, trip } = await import('../log/testing');
  const { unmount } = render(<CardScreen speciesKey="dflat" now={fresh} onClose={() => {}} />);
  expect(screen.queryByText(/^Your PB/)).toBeNull();
  unmount();
  render(<LogProvider store={memoryStore({ trips: [trip()], catches: [fish()] })} fetchImpl={offline}><CardScreen speciesKey="dflat" now={fresh} onClose={() => {}} /></LogProvider>);
  expect(await screen.findByText('Your PB: 41 cm · Wallys Wharf · 6 Dec')).toBeInTheDocument();
});
