import { render, screen } from '@testing-library/react';
import { SpotSheet } from './SpotSheet';
import { cond, okConditions, spot } from './testing';

const noop = () => {};

it('no zone shows no banner and no "safe" wording', async () => {
  render(<SpotSheet place={spot({ zone: 'none' })} loadConditions={okConditions} onClose={noop} />);
  await screen.findByText('Modelled tide, not for navigation');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(document.body.textContent).not.toMatch(/safe|ok to fish/i);
});
it('no-take spot shows the alert', async () => {
  render(<SpotSheet place={spot({ zone: 'no-take', zoneName: 'Shiprock Aquatic Reserve', zoneSource: 'nsw-dpi' })} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByRole('alert')).toHaveTextContent('No fishing here.');
});
it('unnamed spot uses type label and coordinates', () => {
  render(<SpotSheet place={spot({ name: undefined, type: 'jetty' }, -34.0712, 151.1534)} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByRole('heading', { name: 'Jetty / pier' })).toBeInTheDocument();
  expect(screen.getByText(/-34\.0712, 151\.1534/)).toBeInTheDocument();
});
it('shows parking and toilets distances', () => {
  render(<SpotSheet place={spot({ parkingM: 120, toiletsM: 340 })} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByText('Parking 120 m · Toilets 340 m')).toBeInTheDocument();
});
it('says when nothing is mapped nearby', () => {
  render(<SpotSheet place={spot({})} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByText('No parking or toilets mapped nearby')).toBeInTheDocument();
});
it('shows the open-water distance when the sea point is far', async () => {
  render(<SpotSheet place={spot({})} loadConditions={async () => cond({ seaPoint: { lat: 0, lon: 0, distanceKm: 3.2 } })} onClose={noop} />);
  expect(await screen.findByText('Tide and swell from open water 3.2 km away')).toBeInTheDocument();
  expect(screen.getByText('Modelled tide, not for navigation')).toBeInTheDocument();
});
it('shows tides, wind and bite times', async () => {
  render(<SpotSheet place={spot({})} loadConditions={okConditions} onClose={noop} />);
  expect(await screen.findByText('High 1.62 m · 9:00 am')).toBeInTheDocument();
  expect(screen.getByText('Now 18 km/h SSE, gusts 27')).toBeInTheDocument();
  expect(screen.getByText('Swell 1.4 m SE @ 11 s')).toBeInTheDocument();
  expect(screen.getByText('Sea 21.4 °C')).toBeInTheDocument();
  expect(screen.getByText('Rain last 3 days 5 mm')).toBeInTheDocument();
  expect(screen.getByText('Waxing gibbous · 78% lit')).toBeInTheDocument();
  expect(screen.getByText(/^Major /)).toBeInTheDocument();
});
it('says when there is no sea data nearby', async () => {
  render(<SpotSheet place={spot({})} loadConditions={async () => cond({ seaPoint: null, tides: [] })} onClose={noop} />);
  expect(await screen.findByText('No sea data nearby')).toBeInTheDocument();
});
it('shows retry on error', async () => {
  render(<SpotSheet place={spot({})} loadConditions={async () => { throw new Error('x'); }} onClose={noop} />);
  expect(await screen.findByText("Couldn't load conditions. Check your signal and try again.")).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
});
it('a checked point shows its title and zone', () => {
  render(<SpotSheet place={{ kind: 'point', lat: -34.07, lon: 151.13, zone: { name: 'Shiprock Aquatic Reserve', status: 'no-take', zoneType: '', source: 'nsw-dpi' } }} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByRole('heading', { name: 'Selected point' })).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Shiprock Aquatic Reserve');
});

it('near no-take banner outside NSW does not link to NSW rules', () => {
  render(<SpotSheet place={spot({ nearNoTake: 'Moreton Bay', nearNoTakeSource: 'capad' })} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByText(/Close to a no-take area \(Moreton Bay\)/)).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Official NSW rules' })).toBeNull();
  expect(screen.getByText('From national data. Confirm on your state fisheries website.')).toBeInTheDocument();
});

it('adds the day to tides that are not today, and explains the heights', async () => {
  render(<SpotSheet place={spot({})} loadConditions={async () => cond({ tides: [
    { time: 1_795_726_800 + 3600, heightM: 1.62, kind: 'high' },
    { time: 1_795_726_800 + 25 * 3600, heightM: 1.6, kind: 'high' },
  ] })} onClose={noop} />);
  expect(await screen.findByText('High 1.60 m · Sat 9:00 am')).toBeInTheDocument();
  expect(screen.getByText('High 1.62 m · 9:00 am')).toBeInTheDocument();
  expect(screen.getByText('Heights are from average sea level, so they read lower than printed tide tables.')).toBeInTheDocument();
});

it('explains a tide time correction', async () => {
  render(<SpotSheet place={spot({})} loadConditions={async () => cond({ tideCorrection: { name: 'Sydney estuaries', offsetMin: 30 } })} onClose={noop} />);
  expect(await screen.findByText('Times moved 30 min later for Sydney estuaries, to match published Port Hacking tide times.')).toBeInTheDocument();
});

it('checked point with no nearby spot shows No records nearby', () => {
  render(<SpotSheet place={{ kind: 'point', lat: -34.2, lon: 151.3, zone: null, nearSpot: null }} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByText('No records nearby')).toBeInTheDocument();
});
it('spot lists the fish recorded there', () => {
  render(<SpotSheet place={spot({ fish: 'ybream.4095.388|luderick.4095.220' })} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByRole('button', { name: /Yellowfin bream/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Luderick/ })).toBeInTheDocument();
});
it('checked point uses the nearest spot’s fish', () => {
  const near = { id: 'n2', type: 'jetty' as const, name: 'Kyle Bay wharf', zone: 'none' as const, fish: 'dflat.4095.10' };
  render(<SpotSheet place={{ kind: 'point', lat: -34.2, lon: 151.3, zone: null, nearSpot: near }} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByRole('button', { name: /Dusky flathead/ })).toBeInTheDocument();
  expect(screen.getByText('From the nearest spot, Kyle Bay wharf')).toBeInTheDocument();
});
