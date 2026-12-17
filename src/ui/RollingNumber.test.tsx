import { render, screen } from '@testing-library/react';
import { RollingNumber } from './RollingNumber';

it('shows the value to screen readers', () => {
  const { rerender } = render(<RollingNumber value="394" />);
  expect(screen.getByLabelText('394')).toBeInTheDocument();
  rerender(<RollingNumber value="394" label="394 records" />);
  expect(screen.getByLabelText('394 records')).toBeInTheDocument();
});
it('keeps non-digits as they are', () => {
  const { container } = render(<RollingNumber value="≈ 1.2 kg" />);
  expect(container.textContent).toContain('kg');
  expect(container.querySelectorAll('.roll-digit')).toHaveLength(2);
});
