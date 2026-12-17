import { fireEvent, render, screen, within } from '@testing-library/react';
import { ForecastSheet } from './ForecastSheet';
import { cond48, T0 } from './testing';

const EXPL = 'Each fish’s chart adds up what its guide says it likes (its best tides and times) with dawn, dusk and the moon’s feeding periods. It’s a guide, not a catch prediction.';
const good = (fishKeys: string[], onOpenCard = vi.fn()) =>
  render(<ForecastSheet c={cond48()} fishKeys={fishKeys} initialTab="good" onOpenCard={onOpenCard} onClose={() => {}} now={T0 + 20 * 60} />);

it('shows the explanation exactly', () => {
  good(['ybream']);
  expect(screen.getByText(EXPL)).toBeInTheDocument();
});
it('one chart per recorded card fish, top 3 first', () => {
  good(['ljacket', 'ybream', 'salmon', 'dflat', 'squid', 'gar']);
  const charts = screen.getAllByRole('img', { name: /^Good times for / });
  expect(charts.map(c => c.getAttribute('aria-label'))).toEqual(['Good times for Leatherjackets', 'Good times for Yellowfin bream', 'Good times for Australian salmon']);
  fireEvent.click(screen.getByRole('button', { name: 'Show all 6 fish' }));
  expect(screen.getAllByRole('img', { name: /^Good times for / })).toHaveLength(6);
});
it('each fish row has its photo, IN SEASON badge and a reason line', () => {
  good(['ybream', 'swhiting']);
  const row = screen.getByTestId('good-ybream');
  expect(within(row).getByRole('img', { name: 'Yellowfin bream' })).toBeInTheDocument();
  expect(within(row).getByText('IN SEASON')).toBeInTheDocument();
  expect(within(row).getByText('Moving tide · dawn, dusk, after dark')).toBeInTheDocument();
});
it('no IN SEASON badge outside a fish’s best months', () => {
  const july = T0 - 140 * 86_400; // July
  render(<ForecastSheet c={cond48()} fishKeys={['swhiting']} initialTab="good" onOpenCard={() => {}} onClose={() => {}} now={july} />);
  expect(within(screen.getByTestId('good-swhiting')).queryByText('IN SEASON')).toBeNull();
});
it('bars are coloured by band with % on good bars', () => {
  good(['ybream']);
  const chart = screen.getByRole('img', { name: 'Good times for Yellowfin bream' });
  const bars = chart.querySelectorAll('[data-band]');
  expect(bars).toHaveLength(48);
  const goodBars = chart.querySelectorAll('[data-band="good"]');
  expect(goodBars.length).toBeGreaterThan(0);
  expect(within(chart).getAllByText(/^\d+%$/).length).toBeGreaterThanOrEqual(goodBars.length);
  expect(within(chart).getByText('40%')).toBeInTheDocument();
  expect(within(chart).getByText('65%')).toBeInTheDocument();
});
it('best windows list for the chosen fish', () => {
  good(['ybream', 'dflat']);
  expect(screen.getByRole('heading', { name: 'Best windows for Yellowfin bream' })).toBeInTheDocument();
  expect(screen.getByText('Tomorrow 4–7 am')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('radio', { name: 'Dusky flathead' }));
  expect(screen.getByRole('heading', { name: 'Best windows for Dusky flathead' })).toBeInTheDocument();
});
it('a fish with no tide or time preference says so', () => {
  good(['flounder']);
  expect(within(screen.getByTestId('good-flounder')).getByText('Any tide, any time')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Good times for Flounder' })).toBeInTheDocument();
});
it('no card fish recorded shows the general chart', () => {
  good([]);
  expect(screen.getByRole('img', { name: 'Good times for Any fish' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Best windows for Any fish' })).toBeInTheDocument();
});
it('tapping a fish name opens its card', () => {
  const onOpenCard = vi.fn();
  good(['ybream'], onOpenCard);
  fireEvent.click(screen.getByRole('button', { name: 'Yellowfin bream' }));
  expect(onOpenCard).toHaveBeenCalledWith('ybream');
});
it('the hour strip stays in view on the good times tab', () => {
  good(['ybream']);
  expect(document.querySelector('.sticky-top .hour-strip')).not.toBeNull();
});

// Phase 5: season rules replace IN SEASON.
it('a trout row in the stream closure shows SEASON RULES instead of IN SEASON', () => {
  const july = T0 - 140 * 86_400; // July 2026: trout streams closed, and July is a best month
  render(<ForecastSheet c={cond48()} fishKeys={['rtrout']} initialTab="good" onOpenCard={() => {}} onClose={() => {}} now={july} />);
  const row = screen.getByTestId('good-rtrout');
  expect(within(row).getByText('SEASON RULES')).toHaveClass('badge', 'warn');
  expect(within(row).queryByText('IN SEASON')).toBeNull();
});

// Phase 6: the Weather / Good times switch slides.
it('forecast tabs slide', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { container } = render(<ForecastSheet c={cond48()} fishKeys={['ybream']} onOpenCard={() => {}} onClose={() => {}} now={T0 + 20 * 60} />);
  expect(container.querySelector('.sliding-tabs .slide-indicator')).not.toBeNull();
  expect(screen.getByRole('tab', { name: 'Weather' })).toHaveAttribute('aria-selected', 'true');
  await userEvent.click(screen.getByRole('tab', { name: 'Good times' }));
  expect(screen.getByRole('tab', { name: 'Good times' })).toHaveAttribute('aria-selected', 'true');
});
