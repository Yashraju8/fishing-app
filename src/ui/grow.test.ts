import { growIn, insetFor, shrinkOut, takeOrigin, trackTaps } from './grow';

const rect = (x: number, y: number, w: number, h: number) => ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, toJSON() {} }) as DOMRect;
const BOX = rect(0, 0, 390, 844);

function tile(r = rect(20, 300, 110, 90)) {
  const el = document.createElement('button');
  el.dataset.growOrigin = '';
  el.getBoundingClientRect = () => r;
  document.body.append(el);
  return el;
}
function page() {
  const el = document.createElement('aside');
  el.getBoundingClientRect = () => BOX;
  const calls: { frames: Keyframe[]; opts: KeyframeAnimationOptions }[] = [];
  el.animate = ((frames: Keyframe[], opts: KeyframeAnimationOptions) => {
    calls.push({ frames, opts });
    return { finished: Promise.resolve(), cancel() {} } as unknown as Animation;
  }) as typeof el.animate;
  return { el, calls };
}

describe('takeOrigin', () => {
  let stop: () => void;
  beforeEach(() => { stop = trackTaps(document); });
  afterEach(() => { stop(); document.body.innerHTML = ''; });

  it('returns the tile tapped a moment ago, once', () => {
    const t = tile();
    t.click();
    const at = performance.now();
    expect(takeOrigin(at + 100)).toBe(t);
    expect(takeOrigin(at + 100)).toBeNull();
  });
  it('forgets a tap over 800 ms old', () => {
    tile().click();
    expect(takeOrigin(performance.now() + 900)).toBeNull();
  });
  it('forgets a tile that has gone', () => {
    const t = tile();
    t.click();
    t.remove();
    expect(takeOrigin(performance.now() + 50)).toBeNull();
  });
  it('a tap inside a tile counts for the tile', () => {
    const t = tile();
    const inner = document.createElement('span');
    t.append(inner);
    inner.click();
    expect(takeOrigin(performance.now() + 50)).toBe(t);
  });
});

it('insetFor turns a tile into a clip inset of the page', () => {
  expect(insetFor(rect(20, 300, 110, 90), BOX)).toBe('inset(300px 260px 454px 20px round 16px)');
  expect(insetFor(rect(-10, -5, 50, 50), BOX)).toBe('inset(0px 350px 799px 0px round 16px)');
});

describe('growIn', () => {
  afterEach(() => { document.body.innerHTML = ''; });
  it('grows from the tile', () => {
    const { el, calls } = page();
    growIn(el, tile(), false);
    expect(calls[0].frames[0].clipPath).toBe('inset(300px 260px 454px 20px round 16px)');
    expect(calls[0].frames.at(-1)!.clipPath).toBe('inset(0px 0px 0px 0px round 0px)');
    expect(calls[0].opts.duration).toBe(280);
  });
  it('with Reduce Motion it only fades', () => {
    const { el, calls } = page();
    growIn(el, tile(), true);
    expect(calls[0].frames.map(f => f.opacity)).toEqual([0, 1]);
    expect(calls[0].frames.some(f => 'clipPath' in f)).toBe(false);
  });
  it('without a tile it slides up a little', () => {
    const { el, calls } = page();
    growIn(el, null, false);
    expect(calls[0].frames[0].transform).toBe('translateY(24px)');
  });
  it('does nothing where animate is missing', () => {
    const el = document.createElement('div');
    (el as { animate?: unknown }).animate = undefined;
    expect(growIn(el, null, false)).toBeNull();
  });
});

describe('shrinkOut', () => {
  afterEach(() => { document.body.innerHTML = ''; });
  it('shrinks back into a tile still on screen', async () => {
    const { el, calls } = page();
    el.getBoundingClientRect = () => rect(40, 0, 390, 844); // swiped 40 px
    await shrinkOut(el, tile(), false, 40);
    expect(calls[0].frames[0]).toMatchObject({ clipPath: 'inset(0px 0px 0px 0px round 0px)', transform: 'translateX(40px)' });
    expect(calls[0].frames.at(-1)!.clipPath).toBe('inset(300px 260px 454px 20px round 16px)');
  });
  it('fades when the tile has gone', async () => {
    const { el, calls } = page();
    const t = tile();
    t.remove();
    await shrinkOut(el, t, false);
    expect(calls[0].frames.at(-1)!.opacity).toBe(0);
    expect(calls[0].frames.some(f => 'clipPath' in f)).toBe(false);
  });
  it('fades when the tile is hidden (zero size)', async () => {
    const { el, calls } = page();
    await shrinkOut(el, tile(rect(0, 0, 0, 0)), false);
    expect(calls[0].frames.some(f => 'clipPath' in f)).toBe(false);
  });
});
it('shrinkOut measures the page where it rests, not where a swipe has moved it', async () => {
  const { el, calls } = page();
  el.getBoundingClientRect = () => rect(100, 0, 390, 844); // dragged 100 px right
  await shrinkOut(el, tile(), false, 100);
  expect(calls[0].frames.at(-1)!.clipPath).toBe('inset(300px 260px 454px 20px round 16px)');
  document.body.innerHTML = '';
});
