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
