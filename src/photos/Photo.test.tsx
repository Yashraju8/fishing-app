import { fireEvent, render, screen } from '@testing-library/react';
import { Photo } from './Photo';

it('shimmers until the image loads', () => {
  render(<Photo subject="ybream" name="Yellowfin bream" size="card" />);
  const img = screen.getByRole('img', { name: 'Yellowfin bream' });
  expect(img).toHaveClass('shimmer');
  fireEvent.load(img);
  expect(img).not.toHaveClass('shimmer');
});
