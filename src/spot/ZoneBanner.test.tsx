import { render, screen } from '@testing-library/react';
import { ZoneBanner } from './ZoneBanner';

it('no-take banner is an alert with the zone name', () => {
  render(<ZoneBanner status="no-take" name="Shiprock Aquatic Reserve" source="nsw-dpi" />);
  expect(screen.getByRole('alert')).toHaveTextContent('No fishing here. Shiprock Aquatic Reserve is a no-take area.');
  expect(screen.getByRole('link', { name: 'Official NSW rules' })).toHaveAttribute('href', 'https://www.dpi.nsw.gov.au/fishing/marine-protected-areas');
});
it('near banner warns about the boundary', () => {
  render(<ZoneBanner status="no-take" near name="Shiprock Aquatic Reserve" source="nsw-dpi" />);
  expect(screen.getByText('Close to a no-take area (Shiprock Aquatic Reserve). Check the boundary before you cast.')).toBeInTheDocument();
});
it('restricted and allowed copy', () => {
  render(<><ZoneBanner status="restricted" name="Cronulla HPZ" source="nsw-dpi" /><ZoneBanner status="allowed-with-rules" name="Jervis Bay Marine Park" source="nsw-dpi" /></>);
  expect(screen.getByText('Restricted area: Cronulla HPZ. Some fishing is banned here. Check the rules.')).toBeInTheDocument();
  expect(screen.getByText('Inside Jervis Bay Marine Park. Fishing is allowed, but marine park rules apply.')).toBeInTheDocument();
});
it('shows when the zone map was updated', () => {
  render(<ZoneBanner status="no-take" name="Shiprock Aquatic Reserve" source="nsw-dpi" updated="2026-12-01" />);
  expect(screen.getByText('Zone map updated Dec 2026')).toBeInTheDocument();
});
it('capad zones carry the confirm line', () => {
  render(<ZoneBanner status="restricted" name="Some Park" source="capad" />);
  expect(screen.getByText('From national data. Confirm on your state fisheries website.')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Official NSW rules' })).toBeNull();
});
