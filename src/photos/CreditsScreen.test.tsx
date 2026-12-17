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
