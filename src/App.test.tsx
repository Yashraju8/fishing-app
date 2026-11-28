import { render, screen } from '@testing-library/react';
import App from './App';

it('renders the app title for screen readers', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Fishing spots' })).toBeInTheDocument();
});

it('Getting started button opens the start screen', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Getting started' }));
  expect(screen.getByRole('heading', { name: 'Getting started' })).toBeInTheDocument();
});
