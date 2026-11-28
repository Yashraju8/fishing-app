import { fireEvent, render, screen } from '@testing-library/react';
import { BaitCarousel } from './BaitCarousel';

it('baits follow the chosen fish, main bait first', () => {
  render(<BaitCarousel fishKeys={['ybream', 'dflat']} />);
  expect(screen.getByRole('heading', { name: 'Baits for Yellowfin bream' })).toBeInTheDocument();
  const names = () => screen.getAllByTestId('bait').map(b => b.textContent);
  expect(names()[0]).toBe('Peeled prawn');
  fireEvent.click(screen.getByRole('radio', { name: 'Dusky flathead' }));
  expect(screen.getByRole('heading', { name: 'Baits for Dusky flathead' })).toBeInTheDocument();
  expect(names()).toEqual(['Whitebait', 'Peeled prawn', 'Live poddy mullet']);
});
it('a bait with no photo shows its name on a placeholder', () => {
  render(<BaitCarousel fishKeys={['bscrab']} />);
  expect(screen.getAllByText('Fish frames').length).toBeGreaterThan(0);
});
it('nothing shows without card fish', () => {
  const { container } = render(<BaitCarousel fishKeys={[]} />);
  expect(container).toBeEmptyDOMElement();
});
