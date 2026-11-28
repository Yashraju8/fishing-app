import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FishRecorded } from './FishRecorded';

it('shows No records nearby when the spot has no fish string', () => {
  render(<FishRecorded fish={undefined} onOpenCard={() => {}} />);
  expect(screen.getByText('No records nearby')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Fish recorded here' })).toBeInTheDocument();
});

it('only fish with cards are links', async () => {
  const open = vi.fn();
  render(<FishRecorded fish="ybream.4095.37|salmon.7.5" onOpenCard={open} />);
  await userEvent.click(screen.getByRole('button', { name: /Yellowfin bream/ }));
  expect(open).toHaveBeenCalledWith('ybream');
  expect(screen.queryByRole('button', { name: /Australian salmon/ })).toBeNull();
  expect(screen.getByText('Australian salmon')).toBeInTheDocument();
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
  expect(screen.getByTestId('fish-salmon')).not.toHaveTextContent('IN SEASON'); // no card, no season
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
