import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FishRecorded } from './FishRecorded';

it('shows No records nearby when the spot has no fish string', () => {
  render(<FishRecorded fish={undefined} onOpenCard={() => {}} />);
  expect(screen.getByText('No records nearby')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Fish recorded here' })).toBeInTheDocument();
});

it('every recorded fish opens its guide', async () => {
  const open = vi.fn();
  render(<FishRecorded fish="ybream.4095.37|salmon.7.5" onOpenCard={open} />);
  await userEvent.click(screen.getByRole('button', { name: /Yellowfin bream/ }));
  expect(open).toHaveBeenCalledWith('ybream');
  await userEvent.click(screen.getByRole('button', { name: 'Australian salmon' }));
  expect(open).toHaveBeenCalledWith('salmon');
  expect(screen.getByText('Recorded here (sightings and surveys), not a forecast')).toBeInTheDocument();
});

it('month strip is labelled for screen readers', () => {
  render(<FishRecorded fish="ybream.2049.3" onOpenCard={() => {}} />);
  expect(screen.getByLabelText('Recorded in Jan, Dec')).toBeInTheDocument();
});

it('skips fish keys the app does not know', () => {
  render(<FishRecorded fish="zzz.7.5" onOpenCard={() => {}} />);
  expect(screen.getByText('No records nearby')).toBeInTheDocument();
});

// Phase 3: photo cards.
it('fish cards show photo, name, records and IN SEASON', () => {
  render(<FishRecorded fish="ybream.4095.388|swhiting.4095.71|salmon.7.1200" onOpenCard={() => {}} month={11} />);
  const bream = screen.getByTestId('fish-ybream');
  expect(bream.querySelector('img')?.getAttribute('alt')).toBe('Yellowfin bream');
  expect(bream).toHaveTextContent('388 records');
  expect(bream).toHaveTextContent('IN SEASON');
  expect(screen.getByTestId('fish-salmon')).toHaveTextContent('1,200 records');
  expect(screen.getByTestId('fish-salmon')).toHaveTextContent('IN SEASON'); // salmon: Oct–Apr
});
it('no IN SEASON badge outside the best months', () => {
  render(<FishRecorded fish="swhiting.4095.71" onOpenCard={() => {}} month={7} />);
  expect(screen.getByTestId('fish-swhiting')).not.toHaveTextContent('IN SEASON');
});
it('one record reads "1 record"', () => {
  render(<FishRecorded fish="dflat.1.1" onOpenCard={() => {}} month={11} />);
  expect(screen.getByTestId('fish-dflat')).toHaveTextContent('1 record');
  expect(screen.getByTestId('fish-dflat')).not.toHaveTextContent('1 records');
});

// Phase 5: season rules replace IN SEASON.
it('a fish under a season rule shows SEASON RULES, never IN SEASON', () => {
  const july = Date.parse('2026-07-10T10:00:00+10:00') / 1000; // trout streams closed; trout best months include July
  render(<FishRecorded fish="rtrout.4095.30|gperch.4095.12" onOpenCard={() => {}} month={7} now={july} />);
  const trout = screen.getByTestId('fish-rtrout');
  expect(trout).toHaveTextContent('SEASON RULES');
  expect(trout).not.toHaveTextContent('IN SEASON');
  expect(within(trout).getByText('SEASON RULES')).toHaveClass('badge', 'warn');
  expect(screen.getByTestId('fish-gperch')).not.toHaveTextContent('SEASON RULES');
});
it('the same trout out of the closure shows IN SEASON', () => {
  const april = Date.parse('2027-04-10T10:00:00+10:00') / 1000;
  render(<FishRecorded fish="rtrout.4095.30" onOpenCard={() => {}} month={4} now={april} />);
  expect(screen.getByTestId('fish-rtrout')).toHaveTextContent('IN SEASON');
  expect(screen.getByTestId('fish-rtrout')).not.toHaveTextContent('SEASON RULES');
});
