import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KNOTS } from './knots';
import { StartScreen } from './StartScreen';

it('Getting started shows the kit total and both knots', () => {
  render(<StartScreen onClose={() => {}} />);
  expect(screen.getByText(/^About \$\d+–\$\d+ in total$/)).toBeInTheDocument();
  for (const k of KNOTS) expect(screen.getByRole('heading', { name: k.name })).toBeInTheDocument();
});

it('shows the licence link and every knot diagram', () => {
  render(<StartScreen onClose={() => {}} />);
  expect(screen.getByRole('link', { name: /licence/i })).toHaveAttribute('href', expect.stringMatching(/^https:\/\/www\.service\.nsw\.gov\.au\//));
  const diagrams = KNOTS.reduce((n, k) => n + k.steps.length, 0);
  expect(screen.getAllByRole('img').length).toBeGreaterThanOrEqual(diagrams);
});

it('photo credits screen lists every photo with its licence', async () => {
  render(<StartScreen onClose={() => {}} />);
  await userEvent.click(screen.getByRole('button', { name: 'Photo credits' }));
  const list = screen.getByRole('list', { name: 'Photo credits' });
  const credits = (await import('../photos/credits.json')).default as Record<string, { licence: string }>;
  const grid = (await import('../photos/grid-credits.json')).default as Record<string, { licence: string }>;
  expect(list.querySelectorAll('li')).toHaveLength(Object.keys(credits).length + Object.keys(grid).length);
  expect(list).toHaveTextContent('Yellowfin bream');
  expect(list).toHaveTextContent('Fish strips');
  expect(list).toHaveTextContent('CC BY-SA 4.0');
});


// Phase 6: Getting started is a page of the Guides tab; the fish grid lives on the Guides tab itself.
it('has no fish grid', () => {
  render(<StartScreen onClose={() => {}} />);
  expect(screen.queryByRole('heading', { name: 'Fish guides' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Yellowfin bream' })).toBeNull();
});
it('Back calls onClose', async () => {
  const close = vi.fn();
  render(<StartScreen onClose={close} />);
  await userEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(close).toHaveBeenCalled();
});
