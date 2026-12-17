// Origin awareness (Phase 6.1): a page grows out of what you tapped and shrinks back into it.

const FRESH_MS = 800;
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const FULL = 'inset(0px 0px 0px 0px round 0px)';
let last: { el: Element; at: number } | null = null;

/** Remembers the last tile, card, button or link tapped. Returns a function that stops listening. */
export function trackTaps(doc: Document = document): () => void {
  const on = (e: Event) => {
    const t = e.target instanceof Element ? e.target : null;
    const el = t?.closest('[data-grow-origin]') ?? t?.closest('button, a');
    if (el) last = { el, at: performance.now() };
  };
  doc.addEventListener('click', on, true);
  return () => doc.removeEventListener('click', on, true);
}

/** The element tapped within the last 800 ms, if it's still in the page. Hands it out once. */
export function takeOrigin(now = performance.now()): Element | null {
  const hit = last;
  last = null;
  return hit && now - hit.at <= FRESH_MS && hit.el.isConnected ? hit.el : null;
}

/** A clip-path inset that shows only `rect` of a page whose box is `box`. */
export function insetFor(rect: DOMRect, box: DOMRect): string {
  const px = (n: number) => `${Math.max(0, Math.round(n))}px`;
  return `inset(${px(rect.top - box.top)} ${px(box.right - rect.right)} ${px(box.bottom - rect.bottom)} ${px(rect.left - box.left)} round 16px)`;
}

function onScreen(el: Element | null, box: DOMRect): DOMRect | null {
  if (!el?.isConnected) return null;
  const r = el.getBoundingClientRect();
  const shown = r.width > 0 && r.height > 0 && r.bottom > box.top && r.top < box.bottom && r.right > box.left && r.left < box.right;
  return shown ? r : null;
}

const canAnimate = (el: HTMLElement) => typeof el.animate === 'function';

/** Opens a page: grows from the tapped tile, or slides up a little with no tile, or fades with Reduce Motion. */
export function growIn(el: HTMLElement, origin: Element | null, reduced: boolean): Animation | null {
  if (!canAnimate(el)) return null;
  if (reduced) return el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
  const box = el.getBoundingClientRect();
  const from = onScreen(origin, box);
  if (!from) return el.animate([{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: EASE });
  return el.animate([{ clipPath: insetFor(from, box) }, { clipPath: FULL }], { duration: 280, easing: EASE });
}

/** Closes a page: shrinks into the tile if it's still on screen, else fades. `fromX` = where a swipe left it. */
export async function shrinkOut(el: HTMLElement, origin: Element | null, reduced: boolean, fromX = 0): Promise<void> {
  if (!canAnimate(el)) return;
  // A swipe has moved the page fromX px to the right: measure it where it rests.
  const r = el.getBoundingClientRect();
  const box = { ...r.toJSON?.(), x: r.x - fromX, left: r.left - fromX, right: r.right - fromX, top: r.top, bottom: r.bottom, width: r.width, height: r.height } as DOMRect;
  const to = reduced ? null : onScreen(origin, box);
  const start = fromX ? `translateX(${fromX}px)` : 'none';
  const anim = to
    ? el.animate([{ clipPath: FULL, transform: start }, { clipPath: insetFor(to, box), transform: 'none' }], { duration: 240, easing: EASE, fill: 'forwards' })
    : el.animate([{ opacity: 1, transform: start }, { opacity: 0, transform: start }], { duration: 150, easing: 'ease-in', fill: 'forwards' });
  await anim.finished.catch(() => {});
}
