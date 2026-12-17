import { render, screen, within } from '@testing-library/react';
import { CreditsScreen } from './CreditsScreen';

it('lists grid pictures after the photos', () => {
  render(<CreditsScreen onClose={() => {}} />);
  const list = screen.getByRole('list', { name: 'Photo credits' });
  const grid = within(list).getByText('Yellowfin bream (grid picture)');
  const photo = within(list).getByText('Yellowfin bream');
  expect(photo.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(grid.closest('li')!.textContent).toContain('(background removed)');
});

// Phase 6.1: swipe back from the left edge.
it('swiping from the left edge goes back', async () => {
  const { fireEvent, waitFor: wait } = await import('@testing-library/react');
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, width: 390, height: 844, right: 390, bottom: 844, toJSON() {} } as DOMRect);
  const onClose = vi.fn();
  render(<CreditsScreen onClose={onClose} />);
  const page = screen.getByRole('complementary', { name: 'Photo credits' });
  fireEvent.pointerDown(page, { clientX: 6, clientY: 400, pointerId: 1 });
  fireEvent.pointerMove(page, { clientX: 250, clientY: 402, pointerId: 1 });
  fireEvent.pointerUp(page, { clientX: 250, clientY: 402, pointerId: 1 });
  await wait(() => expect(onClose).toHaveBeenCalledTimes(1));
  vi.restoreAllMocks();
});
