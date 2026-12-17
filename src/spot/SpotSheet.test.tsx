import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { cond48, T0 } from '../forecast/testing';
import { SpotSheet } from './SpotSheet';
import { cond, okConditions, spot } from './testing';

const noop = () => {};
// Conditions in the fixtures start at 8 am on 27 Nov 2026; the sheet reads the clock for "now".
beforeEach(() => { vi.setSystemTime(new Date((1_795_726_800 + 1200) * 1000)); });
afterEach(() => { vi.useRealTimers(); });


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
it('next 24 hours shows tide, good times and wind/rain mini charts', async () => {
  const onOpenForecast = vi.fn();
  render(<SpotSheet place={spot({ fish: 'ybream.4095.388' })} loadConditions={async () => cond48()} onOpenForecast={onOpenForecast} now={T0 + 1200} onClose={noop} />);
  expect(await screen.findByRole('heading', { name: 'Next 24 hours' })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Tide' })).toBeInTheDocument();
  expect(screen.getByText('High 12:18 pm · +0.65 m')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Good times for Yellowfin bream' })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Wind and rain' })).toBeInTheDocument();
  expect(screen.getByText('Rain 8–11 pm')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Full forecast' }));
  expect(onOpenForecast).toHaveBeenCalledWith(expect.objectContaining({ hours: expect.any(Array) }), ['ybream']);
});
it('Forecast button opens the forecast once conditions load', async () => {
  const onOpenForecast = vi.fn();
  render(<SpotSheet place={spot({})} loadConditions={okConditions} onOpenForecast={onOpenForecast} onClose={noop} />);
  const btn = screen.getByRole('button', { name: 'Forecast' });
  expect(btn).toBeDisabled();
  await waitFor(() => expect(btn).toBeEnabled());
  fireEvent.click(btn);
  expect(onOpenForecast).toHaveBeenCalledWith(expect.objectContaining({ fetchedAt: expect.any(Number) }), []);
});
it('header shows type and distance from you', () => {
  render(<SpotSheet place={spot({})} you={{ lat: -34.0735, lon: 151.1758 }} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByText('Jetty / pier · 2.1 km away')).toBeInTheDocument();
});
it('no distance without your position', () => {
  render(<SpotSheet place={spot({})} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByText('Jetty / pier')).toBeInTheDocument();
});
it('Directions opens Apple Maps', () => {
  render(<SpotSheet place={spot({})} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByRole('link', { name: 'Directions' })).toHaveAttribute('href', 'https://maps.apple.com/?daddr=-34.0735,151.153&dirflg=d');
});
it('Fish guides button opens the guides', () => {
  const onOpenGuides = vi.fn();
  render(<SpotSheet place={spot({})} loadConditions={okConditions} onOpenGuides={onOpenGuides} onClose={noop} />);
  fireEvent.click(screen.getByRole('button', { name: 'Fish guides' }));
  expect(onOpenGuides).toHaveBeenCalled();
});
it('baits show for the fish recorded here', () => {
  render(<SpotSheet place={spot({ fish: 'dflat.4095.10|salmon.7.5' })} loadConditions={okConditions} onClose={noop} />);
  expect(screen.getByRole('heading', { name: 'Baits for Dusky flathead' })).toBeInTheDocument();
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

it('explains the tide heights', async () => {
  render(<SpotSheet place={spot({})} loadConditions={okConditions} onClose={noop} />);
  expect(await screen.findByText('Heights are from average sea level, so they read lower than printed tide tables.')).toBeInTheDocument();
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

// Phase 6: one cyan button, and a shimmer while conditions load.
it('one cyan button while a trip is on', async () => {
  const { LogProvider } = await import('../log/LogContext');
  const { memoryStore } = await import('../log/store');
  const { offline, trip } = await import('../log/testing');
  const place = spot({ id: 's1', name: 'Wallys Wharf' }, -34.05, 151.1);
  const { container, unmount } = render(<LogProvider store={memoryStore({ trips: [trip()], catches: [] })} fetchImpl={offline}>
    <SpotSheet place={place} loadConditions={okConditions} onClose={noop} />
  </LogProvider>);
  await screen.findByText(/^Fishing here since/);
  expect([...container.querySelectorAll('button.primary')].map(b => b.textContent)).toEqual(['Log a fish']);
  unmount();
  const free = render(<LogProvider store={memoryStore()} fetchImpl={offline}><SpotSheet place={place} loadConditions={okConditions} onClose={noop} /></LogProvider>);
  await screen.findByRole('button', { name: 'Start fishing' });
  expect([...free.container.querySelectorAll('button.primary')].map(b => b.textContent)).toEqual(['Forecast']);
});
it('loading shows a shimmer with a status for screen readers', () => {
  const { container } = render(<SpotSheet place={spot({})} loadConditions={() => new Promise(() => {})} onClose={noop} />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading conditions');
  expect(container.querySelectorAll('.shimmer-block')).toHaveLength(3);
  expect(screen.queryByText('Loading conditions…')).toBeNull();
});
