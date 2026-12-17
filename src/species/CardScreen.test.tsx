import { render, screen, waitFor, within } from '@testing-library/react';
import { CardScreen } from './CardScreen';
import { TACKLE, bcfSearchUrl } from './tackle';
import { NSW_FRESH_LIMITS_URL, NSW_LIMITS_URL } from './limits';

const fresh = new Date('2026-12-01T10:00:00+11:00');

it('card shows limits with checked date and official link', () => {
  render(<CardScreen speciesKey="swhiting" now={fresh} onClose={() => {}} />);
  expect(screen.getByText(/^Legal length \d+ cm · Bag \d+/)).toBeInTheDocument();
  expect(screen.getByText(/^Last checked \d{1,2} [A-Z][a-z]{2} 2026$/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official NSW limits' })).toHaveAttribute('href', NSW_LIMITS_URL);
  expect(screen.queryByText(/over 6 months ago/)).toBeNull();
});

it('card warns when limits are over 6 months old', () => {
  render(<CardScreen speciesKey="swhiting" now={new Date('2027-06-01T10:00:00+10:00')} onClose={() => {}} />);
  expect(screen.getByText(/^NSW limits last checked \d{1,2} [A-Z][a-z]{2} 2026, over 6 months ago\. Check the official page\.$/)).toBeInTheDocument();
});

it('card puts bait before lure, in the set order', () => {
  render(<CardScreen speciesKey="ybream" now={fresh} onClose={() => {}} />);
  const headings = screen.getAllByRole('heading').map(h => h.textContent);
  const order = ['Yellowfin bream', 'Best months', 'How to spot it', 'Where to find it', 'Baits', 'Rigs', 'Lures', 'Sources'];
  expect(order.map(h => headings.indexOf(h))).toEqual([...order.map(h => headings.indexOf(h))].sort((a, b) => a - b));
  expect(order.every(h => headings.includes(h))).toBe(true);
});

it('card lists rig steps in order and links FishSmart under the sources', () => {
  render(<CardScreen speciesKey="dflat" now={fresh} onClose={() => {}} />);
  expect(screen.getAllByRole('listitem').some(li => /uni knot/.test(li.textContent ?? ''))).toBe(true);
  expect(screen.getByRole('link', { name: /FishSmart/ })).toHaveAttribute('href', 'https://www.dpi.nsw.gov.au/fishing/recreational/resources/fishsmart-app');
});

it('card shows a limit note when there is one', () => {
  render(<CardScreen speciesKey="dflat" now={fresh} onClose={() => {}} />);
  expect(screen.getByText('Release any dusky flathead over 70 cm.')).toBeInTheDocument();
});

// Phase 3: photos.
it('card shows the hero photo with its credit and licence', () => {
  render(<CardScreen speciesKey="ybream" now={fresh} onClose={() => {}} />);
  expect(screen.getByRole('img', { name: 'Yellowfin bream' })).toHaveAttribute('src', expect.stringContaining('photos/ybream.webp'));
  const credit = screen.getByRole('link', { name: 'Photo: Mark McGrouther, Australian Museum · CC BY 3.0 au' });
  expect(credit).toHaveAttribute('href', expect.stringMatching(/^https:\/\/commons\.wikimedia\.org\//));
});
it('bait rig shows the bait photos', () => {
  render(<CardScreen speciesKey="dflat" now={fresh} onClose={() => {}} />);
  for (const name of ['Whitebait', 'Peeled prawn', 'Live poddy mullet']) expect(screen.getByRole('img', { name })).toBeInTheDocument();
});

// Phase 3.1: optional guide parts.
it('kingfish shows the Outfit row, tailor has none', () => {
  const { unmount } = render(<CardScreen speciesKey="king" now={fresh} onClose={() => {}} />);
  expect(screen.getByText('Outfit')).toBeInTheDocument();
  expect(screen.getByText(/\$100–240/)).toBeInTheDocument();
  unmount();
  render(<CardScreen speciesKey="tailor" now={fresh} onClose={() => {}} />);
  expect(screen.queryByText('Outfit')).toBeNull();
});
it('rock blackfish shows the Caution box, tailor has none', () => {
  const { unmount } = render(<CardScreen speciesKey="drummer" now={fresh} onClose={() => {}} />);
  expect(screen.getByRole('note', { name: 'Caution' })).toHaveTextContent(/lifejacket/);
  unmount();
  render(<CardScreen speciesKey="tailor" now={fresh} onClose={() => {}} />);
  expect(screen.queryByRole('note', { name: 'Caution' })).toBeNull();
});

// Phase 4: your PB on the guide.
it('CardScreen shows your PB only when you have one', async () => {
  const { LogProvider } = await import('../log/LogContext');
  const { memoryStore } = await import('../log/store');
  const { fish, offline, trip } = await import('../log/testing');
  const { unmount } = render(<CardScreen speciesKey="dflat" now={fresh} onClose={() => {}} />);
  expect(screen.queryByText(/^Your PB/)).toBeNull();
  unmount();
  render(<LogProvider store={memoryStore({ trips: [trip()], catches: [fish()] })} fetchImpl={offline}><CardScreen speciesKey="dflat" now={fresh} onClose={() => {}} /></LogProvider>);
  expect(await screen.findByText('Your PB: 41 cm · Wallys Wharf · 6 Dec')).toBeInTheDocument();
});

// Phase 5: seasons, pests, freshwater page.
it('bass guide states its season and where it applies', () => {
  render(<CardScreen speciesKey="bass" now={fresh} onClose={() => {}} />);
  expect(screen.getByText('Rivers below dams, and estuaries: catch and release only, 1 May to 31 Aug. Dams, and rivers above dams, are open all year.')).toBeInTheDocument();
  expect(screen.queryByText(/ now, until /)).toBeNull();
});
it('trout guide shows the next closure dates, and a closed-now line while it is on', () => {
  const { unmount } = render(<CardScreen speciesKey="rtrout" now={fresh} onClose={() => {}} />);
  expect(screen.getByText(/\(15 Jun to 1 Oct 2027\)/)).toBeInTheDocument();
  expect(screen.queryByText(/closed now/i)).toBeNull();
  unmount();
  render(<CardScreen speciesKey="rtrout" now={new Date('2027-06-20T10:00:00+10:00')} onClose={() => {}} />);
  const line = screen.getByText('Trout streams are closed now, until 1 Oct.');
  expect(line).toHaveClass('season-now');
});
it('carp guide has a Pest fish note', () => {
  render(<CardScreen speciesKey="carp" now={fresh} onClose={() => {}} />);
  expect(screen.getByRole('note', { name: 'Pest fish' })).toHaveTextContent(/killed humanely/);
});
it('freshwater guide links the freshwater page with its own checked date', () => {
  render(<CardScreen speciesKey="gperch" now={fresh} onClose={() => {}} />);
  expect(screen.getByText('Last checked 2 Dec 2026')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official NSW freshwater limits' })).toHaveAttribute('href', NSW_FRESH_LIMITS_URL);
});
it('freshwater staleness counts from the freshwater checked date', () => {
  const day = new Date('2027-05-31T10:00:00+10:00'); // saltwater (28 Nov) is over 183 days old, freshwater (2 Dec) is not
  const { unmount } = render(<CardScreen speciesKey="swhiting" now={day} onClose={() => {}} />);
  expect(screen.getByText(/over 6 months ago/)).toBeInTheDocument();
  unmount();
  render(<CardScreen speciesKey="gperch" now={day} onClose={() => {}} />);
  expect(screen.queryByText(/over 6 months ago/)).toBeNull();
});

// Phase 6: guides close with Back.
it('Back closes the guide', async () => {
  const { default: userEvent } = await import('@testing-library/user-event');
  const onClose = vi.fn();
  render(<CardScreen speciesKey="ybream" now={fresh} onClose={onClose} />);
  await userEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(onClose).toHaveBeenCalled();
});

// Phase 6: look D (field notebook in night tide).
it('cod in look D', () => {
  render(<CardScreen speciesKey="cod" onClose={() => {}} now={new Date('2026-12-17T12:00:00+10:00')} />);
  expect(screen.getByText('FRESHWATER GUIDE')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 2, name: 'Murray cod' })).toBeInTheDocument();
  expect(screen.getByText('Maccullochella peelii')).toBeInTheDocument();
  expect(screen.getByText('Open now')).toBeInTheDocument();
  const tile = (label: string) => screen.getByText(label).closest('.fact-tile') as HTMLElement;
  expect(tile('LEGAL LENGTH')).toHaveTextContent('55–75 cm');
  expect(tile('BAG')).toHaveTextContent('2 · 4 held');
  expect(tile('BEST TIME')).toHaveTextContent('Low light');
  expect(screen.getByRole('note', { name: 'Don’t mix it up' })).toHaveTextContent('Trout cod');
  expect(screen.getByRole('heading', { name: 'How to spot it' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Best months' })).toBeInTheDocument();
});
it('cod under season rules in October', () => {
  render(<CardScreen speciesKey="cod" onClose={() => {}} now={new Date('2026-10-01T12:00:00+10:00')} />);
  expect(screen.getByText('SEASON RULES')).toBeInTheDocument();
});
it('a saltwater guide says so', () => {
  render(<CardScreen speciesKey="ybream" onClose={() => {}} />);
  expect(screen.getByText('SALTWATER GUIDE')).toBeInTheDocument();
});

// Phase 6.1: the guide grows out of the tile you tapped, and shrinks back into it.
describe('grow from the fish', () => {
  const rect = (x: number, y: number, w: number, h: number) => ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, toJSON() {} }) as DOMRect;
  let calls: { frames: Keyframe[] }[];
  let finish: () => void;
  beforeEach(() => {
    calls = [];
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => rect(0, 0, 390, 844));
    Element.prototype.animate = vi.fn((frames: Keyframe[]) => {
      calls.push({ frames });
      const finished = new Promise<void>(r => { finish = r; });
      return { finished, cancel() {} } as unknown as Animation;
    }) as typeof Element.prototype.animate;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    delete (Element.prototype as { animate?: unknown }).animate;
    document.body.innerHTML = '';
  });
  const tileAt = () => {
    const t = document.createElement('button');
    t.getBoundingClientRect = () => rect(20, 300, 110, 90);
    document.body.append(t);
    return t;
  };

  it('grows from its origin', () => {
    render(<CardScreen speciesKey="ybream" onClose={() => {}} origin={tileAt()} />);
    expect(calls[0].frames[0].clipPath).toBe('inset(300px 260px 454px 20px round 16px)');
  });
  it('with no origin it slides in', () => {
    render(<CardScreen speciesKey="ybream" onClose={() => {}} />);
    expect(calls[0].frames[0].transform).toBe('translateY(24px)');
  });
  it('Back shrinks into the tile, then closes once', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const onClose = vi.fn();
    render(<CardScreen speciesKey="ybream" onClose={onClose} origin={tileAt()} />);
    finish();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(calls).toHaveLength(2);
    expect(calls[1].frames.at(-1)!.clipPath).toBe('inset(300px 260px 454px 20px round 16px)');
    expect(onClose).not.toHaveBeenCalled();
    finish();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});
it('swiping from the left edge closes the guide', async () => {
  const { fireEvent } = await import('@testing-library/react');
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, width: 390, height: 844, right: 390, bottom: 844, toJSON() {} } as DOMRect);
  const onClose = vi.fn();
  render(<CardScreen speciesKey="ybream" onClose={onClose} />);
  const page = screen.getByRole('complementary', { name: 'Yellowfin bream' });
  fireEvent.pointerDown(page, { clientX: 6, clientY: 400, pointerId: 1 });
  fireEvent.pointerMove(page, { clientX: 250, clientY: 402, pointerId: 1 });
  fireEvent.pointerUp(page, { clientX: 250, clientY: 402, pointerId: 1 });
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  vi.restoreAllMocks();
});
it('scrolling past the fish name puts it in the header', async () => {
  const { act } = await import('@testing-library/react');
  const { fireIO, installIO, removeIO } = await import('../test/io');
  installIO();
  try {
    const { container } = render(<CardScreen speciesKey="cod" onClose={() => {}} />);
    const head = container.querySelector('.guide-head')!;
    expect(head.querySelector('.head-title')).toHaveTextContent('Murray cod');
    expect(head).not.toHaveClass('collapsed');
    act(() => fireIO(false));
    expect(head).toHaveClass('collapsed');
  } finally { removeIO(); }
});

// Phase 6.2: baits, rigs and lures.
describe('baits, rigs and lures', () => {
  it('replaces the old Bait rig and Try a lure sections', () => {
    render(<CardScreen speciesKey="ybream" now={fresh} onClose={() => {}} />);
    expect(screen.queryByRole('heading', { name: 'Bait rig' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Try a lure' })).toBeNull();
  });
  it('each bait says where to get it and how to use it', () => {
    render(<CardScreen speciesKey="ybream" now={fresh} onClose={() => {}} />);
    const prawn = TACKLE.ybream.baits[0];
    const item = within(screen.getByRole('list', { name: 'Baits' })).getAllByRole('listitem')[0];
    expect(item).toHaveTextContent(prawn.name);
    expect(item).toHaveTextContent(prawn.where);
    expect(item).toHaveTextContent(prawn.how);
  });
  it('rigs start with the starter rig and its steps, then the extra rigs', () => {
    render(<CardScreen speciesKey="ybream" now={fresh} onClose={() => {}} />);
    const names = screen.getAllByRole('heading', { level: 4 }).map(h => h.textContent);
    expect(names.slice(0, 2)).toEqual(['Starter rig', 'Running sinker rig']);
    expect(screen.getByText(TACKLE.ybream.rigs[0].when)).toBeInTheDocument();
  });
  it('each lure links to a BCF search that opens outside the app, with no picture or price', () => {
    render(<CardScreen speciesKey="ybream" now={fresh} onClose={() => {}} />);
    const link = screen.getByRole('link', { name: 'See Berkley Gulp Shrimp 2in at BCF' });
    expect(link).toHaveAttribute('href', bcfSearchUrl('Berkley Gulp Shrimp 2in'));
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
    expect(link).toHaveTextContent('See it at BCF');
    const lures = screen.getByRole('list', { name: 'Lures' });
    expect(within(lures).queryAllByRole('img')).toHaveLength(0);
    expect(lures.textContent).not.toMatch(/\$/);
    expect(screen.getByText('Lures checked 17 Dec 2026 at BCF. Stock and names change.')).toBeInTheDocument();
  });
  it('crab gear gets its own title and the NSW net rules', () => {
    render(<CardScreen speciesKey="bscrab" now={fresh} onClose={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Crab gear' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Lures' })).toBeNull();
    expect(screen.getByText(/up to 4 hoop or lift nets per person/)).toBeInTheDocument();
    expect(screen.getByText('Crab gear checked 17 Dec 2026 at BCF. Stock and names change.')).toBeInTheDocument();
  });
  it('a fish whose only BCF item is a ready-made rig says gear was checked', () => {
    render(<CardScreen speciesKey="morwong" now={fresh} onClose={() => {}} />);
    expect(screen.getByText('Gear checked 17 Dec 2026 at BCF. Stock and names change.')).toBeInTheDocument();
  });
  it('a fish with no lures says why, and has no buy links', () => {
    render(<CardScreen speciesKey="mullet" now={fresh} onClose={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Lures' })).toBeInTheDocument();
    expect(screen.getByText(TACKLE.mullet.lureNote!)).toBeInTheDocument();
    expect(screen.queryAllByRole('link', { name: /at BCF$/ })).toHaveLength(0);
    expect(screen.queryByRole('list', { name: 'Lures' })).toBeNull();
    expect(screen.queryByText(/Lures checked/)).toBeNull();
  });
  it('a ready-made rig has its own BCF button', () => {
    render(<CardScreen speciesKey="snapper" now={fresh} onClose={() => {}} />);
    expect(screen.getByRole('link', { name: 'See Neptune Snapper Paternoster Rig at BCF' }))
      .toHaveAttribute('href', bcfSearchUrl('Neptune snapper paternoster rig'));
  });
});
