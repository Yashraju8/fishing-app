import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SwipeRow } from './SwipeRow';

const row = (onEdit = vi.fn(), onDelete = vi.fn()) => render(
  <ul><SwipeRow label="Dusky flathead 41 cm" actions={[{ label: 'Edit', onClick: onEdit }, { label: 'Delete', onClick: onDelete, danger: true }]}>
    <span>Dusky flathead 41 cm (≈ 440 g) kept</span>
  </SwipeRow></ul>,
);

it('More shows the actions', async () => {
  const { container } = row();
  const more = screen.getByRole('button', { name: 'More for Dusky flathead 41 cm' });
  expect(more).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(more);
  expect(more).toHaveAttribute('aria-expanded', 'true');
  expect(container.querySelector('.swipe-row')).toHaveClass('open');
  expect(screen.getByRole('button', { name: 'Edit Dusky flathead 41 cm' })).toBeInTheDocument();
});
it('Delete calls back', async () => {
  const onDelete = vi.fn();
  row(vi.fn(), onDelete);
  await userEvent.click(screen.getByRole('button', { name: 'More for Dusky flathead 41 cm' }));
  await userEvent.click(screen.getByRole('button', { name: 'Delete Dusky flathead 41 cm' }));
  expect(onDelete).toHaveBeenCalled();
});
it('a drag left past 60 px opens the actions; a short one doesn’t', () => {
  const { container } = row();
  const face = container.querySelector('.swipe-face')!;
  fireEvent.pointerDown(face, { clientX: 300, clientY: 10, pointerId: 1 });
  fireEvent.pointerMove(face, { clientX: 270, clientY: 10, pointerId: 1 });
  fireEvent.pointerUp(face, { clientX: 270, clientY: 10, pointerId: 1 });
  expect(container.querySelector('.swipe-row')).not.toHaveClass('open');
  fireEvent.pointerDown(face, { clientX: 300, clientY: 10, pointerId: 1 });
  fireEvent.pointerMove(face, { clientX: 220, clientY: 12, pointerId: 1 });
  fireEvent.pointerUp(face, { clientX: 220, clientY: 12, pointerId: 1 });
  expect(container.querySelector('.swipe-row')).toHaveClass('open');
});
it('tabbing to an action opens the row', () => {
  const { container } = row();
  fireEvent.focus(screen.getByRole('button', { name: 'Edit Dusky flathead 41 cm' }));
  expect(container.querySelector('.swipe-row')).toHaveClass('open');
});
