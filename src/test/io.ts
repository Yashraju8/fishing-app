/** A stand-in IntersectionObserver for tests: `fireIO(false)` says every watched element has scrolled out. */
type Cb = (entries: Partial<IntersectionObserverEntry>[]) => void;
const live = new Set<{ cb: Cb; els: Element[] }>();
export function installIO(): void {
  live.clear();
  globalThis.IntersectionObserver = class {
    private rec: { cb: Cb; els: Element[] };
    constructor(cb: Cb) { this.rec = { cb, els: [] }; live.add(this.rec); }
    observe(el: Element) { this.rec.els.push(el); }
    unobserve() {}
    disconnect() { live.delete(this.rec); }
    takeRecords() { return []; }
  } as unknown as typeof IntersectionObserver;
}
export function fireIO(visible: boolean): void {
  for (const r of live) r.cb(r.els.map(target => ({ target, isIntersecting: visible, boundingClientRect: { top: visible ? 80 : -40, bottom: visible ? 120 : 0 } as DOMRect })));
}
export function removeIO(): void {
  live.clear();
  delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
}
