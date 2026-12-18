import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { NearFile } from '../species/nearby';
import { GuidesScreen } from './GuidesScreen';

vi.mock('../photos/photos', async importOriginal => {
  const real = await importOriginal<typeof import('../photos/photos')>();
  return { ...real, gridPhotoFor: (key: string) => (key === 'cod' ? undefined : real.gridPhotoFor(key)) };
});

// Lilli Pilli (-34.0735, 151.153) sits in cell -682,3023.
const file: NearFile = { v: 1, step: 0.05, species: ['ybream', 'ljacket'], cells: { '-682,3023': [0, 394, 1, 1803] } };
const here = { lat: -34.0735, lon: 151.153, from: 'you' as const };
const ready = { file, status: 'ready' as const };
const fishButtons = () => within(screen.getByRole('list', { name: 'Fish' })).getAllByRole('button');

it('Nearby lists fish near you, most first', () => {
  render(<GuidesScreen onOpenCard={() => {}} where={here} near={ready} />);
  expect(screen.getByRole('heading', { level: 2, name: 'Guides' })).toBeInTheDocument();
  expect(fishButtons().map(b => b.getAttribute('aria-label'))).toEqual(['Leatherjackets', 'Yellowfin bream']);
  expect(within(fishButtons()[0]).getByLabelText('1,803 records')).toBeInTheDocument();
  expect(within(fishButtons()[1]).getByLabelText('394 records')).toBeInTheDocument();
  expect(screen.getByText('Atlas of Living Australia records within 10 km of you since 2000')).toBeInTheDocument();
});

it('A–Z lists all 32 with 0 shown', async () => {
  render(<GuidesScreen onOpenCard={() => {}} where={here} near={ready} />);
  await userEvent.click(screen.getByRole('tab', { name: 'A–Z' }));
  expect(fishButtons()).toHaveLength(32);
  expect(fishButtons()[0]).toHaveAttribute('aria-label', 'Australian bass');
  const cod = screen.getByRole('button', { name: 'Murray cod' });
  expect(within(cod).getByLabelText('0 records')).toBeInTheDocument();
});

it('tapping a fish opens its guide', async () => {
  const open = vi.fn();
  render(<GuidesScreen onOpenCard={open} where={here} near={ready} />);
  await userEvent.click(screen.getByRole('button', { name: 'Yellowfin bream' }));
  expect(open).toHaveBeenCalledWith('ybream');
});

it('missing data says so and A–Z still works', async () => {
  render(<GuidesScreen onOpenCard={() => {}} where={here} near={{ file: null, status: 'missing' }} />);
  expect(screen.getByText('Records near you aren’t available yet. A–Z lists every fish.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('tab', { name: 'A–Z' }));
  expect(fishButtons()).toHaveLength(32);
  expect(screen.queryByLabelText('0 records')).toBeNull();
});

it('no location and no map position reads as missing', () => {
  render(<GuidesScreen onOpenCard={() => {}} where={null} near={ready} />);
  expect(screen.getByText('Records near you aren’t available yet. A–Z lists every fish.')).toBeInTheDocument();
});

it('no fish nearby says to try A–Z', () => {
  render(<GuidesScreen onOpenCard={() => {}} where={{ lat: -12.4, lon: 130.8, from: 'map' }} near={ready} />);
  expect(screen.getByText('No records within 10 km. Try A–Z or move the map.')).toBeInTheDocument();
});

it('the line says map centre when location is off', () => {
  render(<GuidesScreen onOpenCard={() => {}} where={{ ...here, from: 'map' }} near={ready} />);
  expect(screen.getByText('Atlas of Living Australia records within 10 km of the map’s centre since 2000')).toBeInTheDocument();
});

it('a fish without a grid picture falls back to its photo', async () => {
  render(<GuidesScreen onOpenCard={() => {}} where={here} near={ready} />);
  await userEvent.click(screen.getByRole('tab', { name: 'A–Z' }));
  const cod = screen.getByRole('button', { name: 'Murray cod' });
  const img = cod.querySelector('img');
  expect(img?.getAttribute('src')).toMatch(/photos\/cod\.webp$/);
  const bream = screen.getByRole('button', { name: 'Yellowfin bream' });
  expect(bream.querySelector('img')?.getAttribute('src')).toMatch(/photos\/grid\/ybream\.webp$/);
});

it('Getting started opens the page and Back returns', async () => {
  render(<GuidesScreen onOpenCard={() => {}} where={here} near={ready} />);
  await userEvent.click(screen.getByRole('button', { name: /Getting started/ }));
  expect(screen.getByRole('heading', { level: 2, name: 'Getting started' })).toBeInTheDocument();
  expect(screen.queryByRole('list', { name: 'Fish' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByRole('list', { name: 'Fish' })).toBeInTheDocument();
});

// Phase 6.1: the big title collapses into a slim bar.
it('the title collapses into a slim bar as you scroll', async () => {
  const { act } = await import('@testing-library/react');
  const { fireIO, installIO, removeIO } = await import('../test/io');
  installIO();
  try {
    const { container } = render(<GuidesScreen onOpenCard={() => {}} where={here} near={ready} />);
    const bar = container.querySelector('.mini-bar')!;
    expect(bar).toHaveTextContent('Guides');
    expect(bar).not.toHaveClass('show');
    act(() => fireIO(false));
    expect(bar).toHaveClass('show');
  } finally { removeIO(); }
});

it('the small title bar is not left showing after Getting started and Back', async () => {
  const { act } = await import('@testing-library/react');
  const { fireIO, installIO, removeIO } = await import('../test/io');
  installIO();
  try {
    const { container } = render(<GuidesScreen onOpenCard={() => {}} where={here} near={ready} />);
    await userEvent.click(screen.getByRole('button', { name: /Getting started/ }));
    act(() => fireIO(true));
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    act(() => fireIO(true));
    expect(container.querySelector('.mini-bar')).not.toHaveClass('show');
  } finally { removeIO(); }
});
