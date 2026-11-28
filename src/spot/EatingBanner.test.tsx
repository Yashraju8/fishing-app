import { render, screen } from '@testing-library/react';
import { EatingBanner } from './EatingBanner';
import { SpotSheet } from './SpotSheet';
import { okConditions, spot } from './testing';

const HARBOUR = 'https://www.foodauthority.nsw.gov.au/consumer/special-care-foods/sydney-harbour-seafood';

it('west of the bridge says not to eat, with the official link', () => {
  render(<EatingBanner area="west" />);
  expect(screen.getByText("Don't eat fish or crabs caught here. NSW advice: seafood from Sydney Harbour west of the Harbour Bridge should not be eaten. Release your catch.")).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official eating advice' })).toHaveAttribute('href', HARBOUR);
});

it('east of the bridge says eat only small amounts', () => {
  render(<EatingBanner area="east" />);
  expect(screen.getByText('Eat only small amounts. NSW advice for seafood caught east of the Harbour Bridge: generally no more than 150 g a month.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official eating advice' })).toHaveAttribute('href', HARBOUR);
});

it('upper Georges River lists the PFAS serves for its stretch', () => {
  render(<EatingBanner area="georges" />);
  expect(screen.getByText(/Rabaul Rd boat ramp to Tom Ugly’s Bridge/)).toBeInTheDocument();
  expect(screen.getByText('Dusky flathead 1 / 2')).toBeInTheDocument();
  expect(screen.getByText('Luderick 4 / no limit')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official eating advice' })).toHaveAttribute('href', expect.stringContaining('epa.nsw.gov.au'));
});

it('Botany Bay lists the PFAS serves and the salmon advice', () => {
  render(<EatingBanner area="botany" />);
  expect(screen.getByText('Tailor 3 / 6')).toBeInTheDocument();
  expect(screen.getByText('Dusky flathead 3 / no limit')).toBeInTheDocument();
  expect(screen.getByText(/Australian salmon: catch and release/)).toBeInTheDocument();
  expect(screen.getByText(/yellowfin leatherjackets/)).toBeInTheDocument();
});

it('zone and eating advice both show, zone first', () => {
  render(<SpotSheet place={spot({ zone: 'restricted', zoneName: 'North Harbour Aquatic Reserve', zoneSource: 'nsw-dpi' }, -33.80, 151.275)} loadConditions={okConditions} onClose={() => {}} />);
  const banners = screen.getAllByText(/North Harbour Aquatic Reserve|Eat only small amounts/);
  expect(banners[0]).toHaveTextContent('North Harbour Aquatic Reserve');
  expect(banners[1]).toHaveTextContent('Eat only small amounts');
  expect(screen.getByRole('link', { name: 'Official eating advice' })).toBeInTheDocument();
});

it('checked points get eating advice too, but lake spots do not', () => {
  const { unmount } = render(<SpotSheet place={{ kind: 'point', lat: -33.855, lon: 151.18, zone: null, nearSpot: null }} loadConditions={okConditions} onClose={() => {}} />);
  expect(screen.getByText(/Don't eat fish or crabs caught here/)).toBeInTheDocument();
  unmount();
  render(<SpotSheet place={spot({ type: 'lake' }, -33.855, 151.18)} loadConditions={okConditions} onClose={() => {}} />);
  expect(screen.queryByText(/Don't eat fish or crabs caught here/)).toBeNull();
});
