import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CARDS } from '../species/cards';
import { BASICS, LICENCE } from './basics';
import { KIT, kitTotal } from './kit';
import { KNOTS } from './knots';

it('kit totals about $200', () => {
  const [lo, hi] = kitTotal(); expect(lo).toBeGreaterThanOrEqual(150); expect(hi).toBeLessThanOrEqual(230);
  expect((lo + hi) / 2).toBeGreaterThanOrEqual(180); expect((lo + hi) / 2).toBeLessThanOrEqual(220);
});

it('every kit item says what to ask for', () => expect(KIT.every(k => k.askFor.length > 10)).toBe(true));

it('every knot step has a diagram', () => {
  expect(KNOTS.length).toBeGreaterThanOrEqual(2);
  for (const k of KNOTS) for (const s of k.steps) expect(typeof s.Diagram).toBe('function');
});

it('every card rig only uses knots we teach', () => {
  const taught = KNOTS.map(k => k.name.toLowerCase());
  for (const c of CARDS) for (const step of c.bait.rigSteps) {
    const m = step.toLowerCase().match(/([a-z -]+ knot)/); if (m) expect(taught.some(t => m[1].includes(t.replace(/ knot$/, ''))), `${c.key}: ${m[1]}`).toBe(true);
  }
});

it('each knot has 3–5 steps drawn in the map style (2 px strokes, currentColor)', () => {
  for (const k of KNOTS) {
    expect(k.steps.length, k.key).toBeGreaterThanOrEqual(3);
    expect(k.steps.length, k.key).toBeLessThanOrEqual(5);
    for (const s of k.steps) {
      const svg = renderToStaticMarkup(createElement(s.Diagram));
      expect(svg, k.key).toMatch(/^<svg/);
      expect(svg, k.key).toContain('stroke-width="2"');
      expect(svg, k.key).toContain('currentColor');
      expect(svg, k.key).toMatch(/role="img"/);
    }
  }
});

it('licence copy names the fees, the exemption for under-18s and the official link', () => {
  expect(LICENCE.text).toMatch(/18/);
  expect(LICENCE.text).toMatch(/\$7/);
  expect(LICENCE.url).toMatch(/^https:\/\/www\.service\.nsw\.gov\.au\//);
});

it('basics are short and never say safe', () => {
  expect(BASICS.length).toBeGreaterThanOrEqual(4);
  expect(JSON.stringify({ KIT, KNOTS: KNOTS.map(k => ({ ...k, steps: k.steps.map(s => s.text) })), LICENCE, BASICS })).not.toMatch(/\bsafe\b|guarantee/i);
});
