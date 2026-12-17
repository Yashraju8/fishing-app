import { render, screen, within } from '@testing-library/react';
import App from './App';

it('renders the app title for screen readers', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Fishing spots' })).toBeInTheDocument();
});

it('the Guides tab shows the guides', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Guides' }));
  expect(screen.getByRole('heading', { level: 2, name: 'Guides' })).toBeVisible();
  // No location and no map in tests: Nearby says so, and A–Z lists every fish.
  expect(await screen.findByText('Records near you aren’t available yet. A–Z lists every fish.')).toBeVisible();
  await userEvent.click(screen.getByRole('tab', { name: 'A–Z' }));
  expect(within(screen.getByRole('list', { name: 'Fish' })).getAllByRole('button')).toHaveLength(32);
  await userEvent.click(screen.getByRole('button', { name: /Getting started/ }));
  expect(screen.getByRole('heading', { level: 2, name: 'Getting started' })).toBeVisible();
});

// Phase 4: the catch log.
it('the Log tab shows My log', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { LogProvider } = await import('./log/LogContext');
  const { memoryStore } = await import('./log/store');
  const { offline } = await import('./log/testing');
  render(<LogProvider store={memoryStore()} fetchImpl={offline}><App /></LogProvider>);
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  expect(screen.getByRole('region', { name: 'My log' })).toBeVisible();
});
it('Log a fish with no trip and no location asks you to choose a spot', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { LogProvider } = await import('./log/LogContext');
  const { memoryStore } = await import('./log/store');
  const { offline } = await import('./log/testing');
  render(<LogProvider store={memoryStore()} fetchImpl={offline}><App /></LogProvider>);
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  await userEvent.click(screen.getByRole('button', { name: 'Log a fish' }));
  expect(await screen.findByText('Choose your spot on the map, then tap Start fishing.')).toBeInTheDocument();
});
it('Log a fish with no trip uses your location', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { LogProvider } = await import('./log/LogContext');
  const { memoryStore } = await import('./log/store');
  const { offline } = await import('./log/testing');
  const getCurrentPosition = vi.fn((ok: PositionCallback) => ok({ coords: { latitude: -34, longitude: 151 } } as GeolocationPosition));
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
  render(<LogProvider store={memoryStore()} fetchImpl={offline}><App /></LogProvider>);
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  await userEvent.click(screen.getByRole('button', { name: 'Log a fish' }));
  const sheet = await screen.findByRole('dialog', { name: 'Log a fish' });
  expect(sheet).toHaveTextContent('Unnamed place');
  Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true });
});

// Phase 6: the tab bar.
it('the tab bar replaces the stacked buttons', () => {
  render(<App />);
  const nav = screen.getByRole('navigation', { name: 'Main' });
  expect(within(nav).getAllByRole('button').map(b => b.textContent)).toEqual(['Map', 'Guides', 'Log']);
  expect(screen.queryByRole('button', { name: 'Getting started' })).toBeNull();
  for (const b of screen.getAllByRole('button', { name: 'Log' })) expect(nav).toContainElement(b);
});
it('a tab keeps its place', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { LogProvider } = await import('./log/LogContext');
  const { memoryStore } = await import('./log/store');
  const { offline } = await import('./log/testing');
  render(<LogProvider store={memoryStore()} fetchImpl={offline}><App /></LogProvider>);
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  await userEvent.click(screen.getByRole('radio', { name: 'My fish' }));
  const nav = screen.getByRole('navigation', { name: 'Main' });
  await userEvent.click(within(nav).getByRole('button', { name: 'Map' }));
  expect(screen.getByRole('region', { name: 'My log', hidden: true })).not.toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Log' }));
  expect(screen.getByRole('radio', { name: 'My fish' })).toBeChecked();
});

// Phase 6.1: a guide opened from the grid grows out of the tile you tapped.
it('a guide opened from the Guides grid grows from its tile', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const frames: Keyframe[][] = [];
  Element.prototype.animate = vi.fn((f: Keyframe[]) => { frames.push(f); return { finished: Promise.resolve(), cancel() {} } as unknown as Animation; }) as typeof Element.prototype.animate;
  try {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: 'Guides' }));
    await userEvent.click(screen.getByRole('tab', { name: 'A–Z' }));
    const tile = screen.getByRole('button', { name: 'Murray cod' });
    vi.spyOn(tile, 'getBoundingClientRect').mockReturnValue({ x: 20, y: 300, left: 20, top: 300, width: 110, height: 90, right: 130, bottom: 390, toJSON() {} } as DOMRect);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, width: 390, height: 844, right: 390, bottom: 844, toJSON() {} } as DOMRect);
    await userEvent.click(tile);
    expect(screen.getByRole('complementary', { name: 'Murray cod' })).toBeInTheDocument();
    expect(frames.at(-1)![0].clipPath).toBe('inset(300px 260px 454px 20px round 16px)');
  } finally {
    vi.restoreAllMocks();
    delete (Element.prototype as { animate?: unknown }).animate;
  }
});
it('scrolling the Guides page down tucks the tab bar away, and up brings it back', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const { fireEvent } = await import('@testing-library/react');
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Guides' }));
  const page = screen.getByRole('region', { name: 'Guides' });
  const nav = screen.getByRole('navigation', { name: 'Main' });
  const scrollTo = (y: number) => { Object.defineProperty(page, 'scrollTop', { configurable: true, value: y }); fireEvent.scroll(page); };
  scrollTo(120);
  expect(nav).toHaveClass('compact');
  scrollTo(80);
  expect(nav).not.toHaveClass('compact');
});
