import { render, screen } from '@testing-library/react';
import { Tick } from './Tick';

it('is a labelled picture', () => {
  render(<Tick />);
  expect(screen.getByRole('img', { name: 'Saved' })).toBeInTheDocument();
});
