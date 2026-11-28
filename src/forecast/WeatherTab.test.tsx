import { fireEvent, render, screen, within } from '@testing-library/react';
import { ForecastSheet } from './ForecastSheet';
import { cond48, T0 } from './testing';

const H = 3600;
const sheet = (c = cond48(), now = T0 + 20 * 60) =>
  render(<ForecastSheet c={c} fishKeys={[]} onOpenCard={() => {}} onClose={() => {}} now={now} />);

it('opens on the weather tab with the hour readout for now', () => {
  sheet();
  expect(screen.getByRole('tab', { name: 'Weather', selected: true })).toBeInTheDocument();
  expect(screen.getByTestId('readout')).toHaveTextContent(/^8 am · /);
});
it('now summary shows temperature, wind and pressure', () => {
  sheet();
  const now = screen.getByTestId('now-summary');
  expect(now).toHaveTextContent('17°');
  expect(within(now).getByText('12 km/h')).toBeInTheDocument();
  expect(within(now).getByText('NNE, gusts 19')).toBeInTheDocument();
  expect(within(now).getByText('1011')).toBeInTheDocument();
  expect(within(now).getByText('hPa · falling')).toBeInTheDocument();
});
it('tide chart labels highs and lows with time and height', () => {
  sheet();
  expect(screen.getByText('High 12:44 am')).toBeInTheDocument();
  expect(screen.getAllByText('+0.65 m').length).toBeGreaterThan(0);
  expect(screen.getByText('m above average sea level · modelled')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Tide' })).toBeInTheDocument();
});
it('wind chart shows speed and compass for each hour', () => {
  sheet();
  const wind = screen.getByRole('img', { name: 'Wind' });
  expect(wind.querySelectorAll('[data-compass]')).toHaveLength(48);
});
it('no sea data shows a note instead of tide and swell', () => {
  sheet(cond48({ seaPoint: null, tides: [], hours: cond48().hours.map(h => ({ ...h, tideM: null, swellM: null, swellPeriodS: null })) }));
  expect(screen.getAllByText('No sea data nearby').length).toBeGreaterThan(0);
  expect(screen.queryByRole('img', { name: 'Tide' })).toBeNull();
  expect(screen.queryByRole('img', { name: 'Swell' })).toBeNull();
});
it('sun and moon chart names rise and set times', () => {
  sheet();
  expect(screen.getByText('Sunrise 5:42 am')).toBeInTheDocument();
  expect(screen.getByText('Sunset 7:56 pm')).toBeInTheDocument();
  expect(screen.getByText('Moonrise 11:36 pm')).toBeInTheDocument();
  expect(screen.getByText('Waning gibbous · 82% lit')).toBeInTheDocument();
});
it('tapping an hour updates the readout', () => {
  sheet();
  const svg = screen.getByRole('img', { name: 'Wind' }).querySelector('svg')!;
  fireEvent.click(svg, { clientX: 12 * 42 + 3 });
  expect(screen.getByTestId('readout')).toHaveTextContent(/^8 pm · .* rain 1.1 mm/);
});
it('charts have text summaries', () => {
  sheet();
  const charts = screen.getAllByRole('img');
  expect(charts.length).toBeGreaterThanOrEqual(6);
  for (const ch of charts) {
    expect(ch.getAttribute('aria-label')).toBeTruthy();
    expect(ch).toHaveAccessibleDescription(/\w/);
  }
});
it('rain shows mm on the bars and in the summary', () => {
  sheet();
  const temp = screen.getByRole('img', { name: 'Temperature and rain' });
  expect(within(temp).getByText('2.8')).toBeInTheDocument();
  expect(temp).toHaveAccessibleDescription(/Rain 4.3 mm in total, most at 9 pm/);
});
it('close button closes the sheet', () => {
  const onClose = vi.fn();
  render(<ForecastSheet c={cond48()} fishKeys={[]} onOpenCard={() => {}} onClose={onClose} now={T0} />);
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(onClose).toHaveBeenCalled();
});

// Final review fixes.
it('a saved forecast says when it was saved', () => {
  sheet(cond48(), T0 + 5 * H);
  expect(screen.getByRole('status')).toHaveTextContent('Saved forecast from 8:00 am · Fri 27 Nov');
});
it('a live forecast shows no saved notice', () => {
  sheet(cond48(), T0 + 20 * 60);
  expect(screen.queryByRole('status')).toBeNull();
});
it('a saved forecast that has run out says so', () => {
  sheet(cond48(), T0 + 50 * H);
  expect(screen.getByRole('status')).toHaveTextContent('This saved forecast has run out. Connect to update it.');
});
it('the hour strip and readout stay in view while scrolling', () => {
  sheet();
  const top = screen.getByTestId('readout').closest('.sticky-top');
  expect(top).not.toBeNull();
  expect(top!.querySelector('.hour-strip')).not.toBeNull();
});
