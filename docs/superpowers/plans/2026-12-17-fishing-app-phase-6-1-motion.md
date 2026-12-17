# Phase 6.1 Motion Touches Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Four motion touches Yash picked: swipe back from the left edge, collapsing titles, a burst on a new PB, and the fish guide growing out of the tile you tapped.

**Architecture:** Hand-written with the Web Animations API (`Element.animate`) and pointer events, like Phase 6's sliding tabs. A capturing click listener remembers where you last tapped; the guide grows from that element's rectangle with an animated `clip-path` and shrinks back into it on close. One hook drives edge swipes on three pages. An IntersectionObserver on each big title switches a slim top bar on.

**Tech Stack:** React 19, TypeScript, Vitest + jsdom (with `Element.prototype.animate`, `IntersectionObserver` and pointer events stubbed in tests).

**Spec:** Design doc (Claude Docs CTpbJv8cd4vc1139kxk1xW, main tab), section "Phase 6.1: Motion touches", approved by Yash 17 Dec 2026 ("Yes, build it").

## Global Constraints

- Phase 6 tokens and look D unchanged: `--bg #07111c`, `--card #101c2a`, `--accent #35c3f0`, `--warn #f2b84b`, `--good #2ed3a0`, Fraunces 600 titles, DM Sans.
- UI timing at most 300 ms (grow 280 ms, shrink 240 ms, spring-back 220 ms); the PB burst is the one exception: under 1 s, once.
- Reduce Motion: no grow (150 ms fade), no burst, swipe back works without the spring, bars switch without sliding.
- No new runtime dependencies.
- Swipe back only on the fish guide, Getting started and Photo credits; never on Log a fish, sheets on the map, or the map.
- Edge zone 24 px from the left; closes past a third of the page width or a flick faster than 0.5 px/ms.

## Review Focus

1. A swipe that starts outside the 24 px edge (a bait carousel, text selection) never moves the page.
2. The tapped tile is gone or hidden when the guide closes (tab switched, list re-rendered): the guide fades instead of shrinking to a stale spot.
3. A guide opened without a recent tap (over 800 ms ago, or from code): it slides in plainly, no stale origin.
4. Back pressed twice, or a swipe during the grow-in: the guide closes once.
5. Reduce Motion on: no clip animation, no burst, no spring.

---

### Task 1: Where you tapped, and grow/shrink

**Files:**
- Create: `src/ui/grow.ts`
- Test: `src/ui/grow.test.ts`

**Interfaces:**
- Produces:
  - `trackTaps(doc?: Document): () => void` — capturing `click` listener; remembers `{ el, at }` for the tapped element's `closest('[data-grow-origin], button, a')`. Returns an unsubscribe.
  - `takeOrigin(now = performance.now()): Element | null` — the remembered element if tapped within 800 ms and still connected; clears it.
  - `insetFor(rect: DOMRect, box: DOMRect): string` — `inset(T R B L round 16px)` in px, clamped at 0.
  - `growIn(el: HTMLElement, origin: Element | null, reduced: boolean): Animation | null` — clip from the origin's rect to `inset(0 round 0)`, 280 ms `cubic-bezier(.2,.8,.2,1)`; reduced → opacity 0→1, 150 ms; no origin → `translateY(24px)`+opacity, 200 ms; no `el.animate` → null.
  - `shrinkOut(el: HTMLElement, origin: Element | null, reduced: boolean, fromX = 0): Promise<void>` — back into the origin's rect (240 ms) when it's connected and visible (non-zero rect inside the viewport), else a fade (150 ms); resolves when done (at once without `el.animate`).

- [ ] **Step 1: Failing tests**: `takeOrigin` returns the tile tapped 100 ms ago, null after 900 ms, null after the element is removed, and only once; `insetFor` maths (tile 20,300,110×90 in 390×844 → `inset(300px 260px 454px 20px round 16px)`); `growIn` keyframes start with that inset and end `inset(0px 0px 0px 0px round 0px)`; reduced → opacity keyframes, no clipPath; `shrinkOut` to a removed origin → opacity fade; resolves.
- [ ] **Step 2: Run; FAIL.** **Step 3: Implement.** **Step 4: Run; PASS.**
- [ ] **Step 5: Commit** `feat: remember where you tapped; grow and shrink helpers`.

### Task 2: The guide grows from the fish

**Files:**
- Modify: `src/App.tsx`, `src/species/CardScreen.tsx`, `src/guides/GuidesScreen.tsx`, `src/spot/FishRecorded.tsx`, `src/styles.css`
- Test: `src/species/CardScreen.test.tsx`

**Interfaces:**
- Consumes: Task 1.
- App calls `trackTaps()` once (effect). CardScreen takes `origin?: Element | null` (App passes `takeOrigin()` when `card` is set); on mount `growIn`; Back calls `shrinkOut` then `onClose` — once, even if pressed twice. Fish tiles and spot fish cards get `data-grow-origin`.

- [ ] **Step 1: Failing tests**: `grows from its origin` (animate called with a clipPath first frame); `Back shrinks then closes once` (two clicks → `onClose` once, after the animation finishes); `no origin slides in`.
- [ ] **Steps 2–4**, full suite.
- [ ] **Step 5: Commit** `feat: fish guides grow out of the tile you tapped`.

### Task 3: Swipe back from the edge

**Files:**
- Create: `src/ui/useEdgeSwipe.ts`
- Modify: `src/species/CardScreen.tsx`, `src/start/StartScreen.tsx`, `src/photos/CreditsScreen.tsx`, `src/styles.css`
- Test: `src/ui/useEdgeSwipe.test.tsx`, `src/species/CardScreen.test.tsx`

**Interfaces:**
- Produces: `useEdgeSwipe(ref: RefObject<HTMLElement | null>, onBack: (dx: number) => void, opts?: { edge?: number; reduced?: boolean }): void` — pointerdown with `clientX ≤ 24` (from the element's left) starts; moves set `transform: translateX(dx)` (dx ≥ 0) and class `swiping`; release past `width / 3` or velocity > 0.5 px/ms calls `onBack(dx)`; else animates back to 0 (220 ms; reduced: at once).
- CardScreen's `onBack(dx)` = `shrinkOut(el, origin, reduced, dx)` then `onClose` (same once-only close as Back).

- [ ] **Step 1: Failing tests**: `a swipe from the edge past a third goes back`; `a short swipe springs back` (transform back to none, no callback); `a quick flick goes back`; `a swipe starting at 60 px does nothing`; CardScreen › `swiping from the edge closes the guide`.
- [ ] **Steps 2–4**, full suite.
- [ ] **Step 5: Commit** `feat: swipe back from the left edge on guides and pages`.

### Task 4: Collapsing titles

**Files:**
- Create: `src/ui/useCollapsed.ts`
- Modify: `src/guides/GuidesScreen.tsx`, `src/log/LogScreen.tsx`, `src/species/CardScreen.tsx`, `src/shell/TabBar.tsx`, `src/App.tsx`, `src/styles.css`
- Test: `src/ui/useCollapsed.test.tsx`, `src/shell/TabBar.test.tsx`, `src/App.test.tsx`, `src/species/CardScreen.test.tsx`

**Interfaces:**
- Produces: `useCollapsed(ref: RefObject<Element | null>): boolean` — true once the watched title has scrolled out (IntersectionObserver, `rootMargin: '-56px 0px 0px 0px'`); false without IntersectionObserver.
- Guides and My log: a `.mini-bar` (aria-hidden, sticky top, safe area) with the page title, class `show` when collapsed. Fish guide: the header's eyebrow swaps to the fish name (class `collapsed` on `.guide-head`).
- `scrollDirection(prev: number, now: number, compact: boolean): boolean` (in `src/shell/TabBar.tsx`) — compact after 4 px down past 40 px; back on 4 px up or under 40 px.
- `TabBar` takes `compact?: boolean` → class `compact` (labels hidden, 48 px tall). App tracks scroll on the Guides and Log tab pages.

- [ ] **Step 1: Failing tests**: hook true/false from a mocked IntersectionObserver; Guides shows `.mini-bar.show` with "Guides" when collapsed; guide head shows the fish name when collapsed; `scrollDirection` cases; TabBar `compact` class; App: scrolling the Guides page down compacts the tab bar, up restores it.
- [ ] **Steps 2–4**, full suite.
- [ ] **Step 5: Commit** `feat: collapsing titles and a tab bar that tucks away`.

### Task 5: Burst on a new PB

**Files:**
- Create: `src/ui/Burst.tsx`
- Modify: `src/log/LogFishSheet.tsx`, `src/styles.css`
- Test: `src/ui/Burst.test.tsx`, `src/log/LogFishSheet.test.tsx`

**Interfaces:**
- Produces: `Burst({ count = 18 }: { count?: number })` — `.burst` with `count` `.burst-bit` spans, each with `--a` (angle, deg), `--d` (distance, px) and `--c` (amber or cyan alternating); CSS keyframes 700 ms, once; `aria-hidden`.
- LogFishSheet renders `<Burst />` behind the tick when a saved message starts `First PB:` or `New PB:`, and Reduce Motion is off.

- [ ] **Step 1: Failing tests**: Burst renders 18 bits with angles spread over 360°; form: a first catch (First PB) bursts; a second smaller catch doesn't; Reduce Motion → no burst.
- [ ] **Steps 2–4**, full suite.
- [ ] **Step 5: Commit** `feat: a burst of scales on a new PB`.

### Task 6: Ship

- [ ] `docs/acceptance/phase-6-1.md` (the design's checks, decisions, test count).
- [ ] Full suite, `npm run build`, local screenshots, self-review against this plan (review package), rulings and minors.
- [ ] Merge `phase-6-1` into `main`, push, confirm the Pages deploy.
- [ ] Delete the plan's workspace; report to Yash with the phone checks.
