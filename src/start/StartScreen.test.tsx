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

it('fish guides open a card', async () => {
  const open = vi.fn();
  render(<StartScreen onClose={() => {}} onOpenCard={open} />);
  await userEvent.click(screen.getByRole('button', { name: 'Dusky flathead' }));
  expect(open).toHaveBeenCalledWith('dflat');
});

it('can open at the fish guides', () => {
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  render(<StartScreen startAt="guides" onOpenCard={() => {}} onClose={() => {}} />);
  expect(scroll).toHaveBeenCalled();
  expect((scroll.mock.contexts[0] as HTMLElement).textContent).toBe('Fish guides');
});

it('fish guides are photo tiles', () => {
  render(<StartScreen onOpenCard={() => {}} onClose={() => {}} />);
  const tile = screen.getByRole('button', { name: 'Yellowfin bream' });
  expect(tile.querySelector('img')).not.toBeNull();
});
it('photo credits screen lists every photo with its licence', async () => {
  render(<StartScreen onOpenCard={() => {}} onClose={() => {}} />);
  await userEvent.click(screen.getByRole('button', { name: 'Photo credits' }));
  const list = screen.getByRole('list', { name: 'Photo credits' });
  const credits = (await import('../photos/credits.json')).default as Record<string, { licence: string }>;
  const grid = (await import('../photos/grid-credits.json')).default as Record<string, { licence: string }>;
  expect(list.querySelectorAll('li')).toHaveLength(Object.keys(credits).length + Object.keys(grid).length);
  expect(list).toHaveTextContent('Yellowfin bream');
  expect(list).toHaveTextContent('Fish strips');
  expect(list).toHaveTextContent('CC BY-SA 4.0');
});

// Phase 5: grouped guides.
it('fish guides are grouped under Saltwater and Freshwater', () => {
  render(<StartScreen onOpenCard={() => {}} onClose={() => {}} />);
  const salt = screen.getByRole('list', { name: 'Saltwater' });
  const fresh = screen.getByRole('list', { name: 'Freshwater' });
  expect(within(salt).getByRole('button', { name: 'Yellowfin bream' })).toBeInTheDocument();
  expect(within(salt).getByRole('button', { name: 'Mahi mahi' })).toBeInTheDocument();
  expect(within(fresh).getByRole('button', { name: 'Murray cod' })).toBeInTheDocument();
  expect(within(fresh).queryByRole('button', { name: 'Yellowfin bream' })).toBeNull();
  expect(within(salt).queryByRole('button', { name: 'Carp' })).toBeNull();
});
