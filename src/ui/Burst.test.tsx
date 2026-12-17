import { render } from '@testing-library/react';
import { Burst } from './Burst';

it('draws 18 scales spread all the way round', () => {
  const { container } = render(<Burst />);
  const burst = container.querySelector('.burst')!;
  expect(burst).toHaveAttribute('aria-hidden', 'true');
  const bits = [...container.querySelectorAll<HTMLElement>('.burst-bit')];
  expect(bits).toHaveLength(18);
  const angles = bits.map(b => parseFloat(b.style.getPropertyValue('--a')));
  expect(Math.min(...angles)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...angles)).toBeGreaterThan(300);
  expect(new Set(bits.map(b => b.style.getPropertyValue('--c'))).size).toBe(2);
});
