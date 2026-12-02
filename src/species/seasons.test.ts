import { fillSeason, seasonDates, seasonStatus, type Season } from './seasons';

const trout: Season = { from: 'june-lw-tue', to: 'oct-lw-fri', guide: 'Streams close {dates}.', warning: 'Closed until {end}.', now: 'Closed now, until {end}.' };
const bass: Season = { from: { m: 5, d: 1 }, to: { m: 8, d: 31 }, guide: 'g', warning: 'w', now: 'n' };
const cod: Season = { from: { m: 9, d: 1 }, to: { m: 11, d: 30 }, guide: 'g', warning: 'w', now: 'n' };
/** Noon in Sydney on an ISO date, as unix seconds. */
const at = (iso: string) => Date.parse(`${iso}T12:00:00+10:00`) / 1000;

it('trout streams close the Tuesday after the June long weekend and reopen after the Friday before the October one', () => {
  expect(seasonDates(trout, 2026)).toEqual({ start: '2026-06-09', end: '2026-10-02' });
  expect(seasonDates(trout, 2027)).toEqual({ start: '2027-06-15', end: '2027-10-01' });
});
it('fixed seasons use their dates', () => {
  expect(seasonDates(bass, 2027)).toEqual({ start: '2027-05-01', end: '2027-08-31' });
  expect(seasonDates(cod, 2026)).toEqual({ start: '2026-09-01', end: '2026-11-30' });
});
it('first and last days are inside; the day after is not', () => {
  expect(seasonStatus(trout, at('2027-06-15'))).toEqual({ inForce: true, start: '2027-06-15', end: '2027-10-01' });
  expect(seasonStatus(trout, at('2027-10-01')).inForce).toBe(true);
  expect(seasonStatus(trout, at('2027-10-02'))).toEqual({ inForce: false, start: '2028-06-13', end: '2028-09-29' });
  expect(seasonStatus(trout, at('2027-06-14')).inForce).toBe(false);
});
it('outside a season, the next one is given', () => {
  expect(seasonStatus(trout, at('2026-12-02'))).toEqual({ inForce: false, start: '2027-06-15', end: '2027-10-01' });
  expect(seasonStatus(cod, at('2026-12-02'))).toEqual({ inForce: false, start: '2027-09-01', end: '2027-11-30' });
  expect(seasonStatus(cod, at('2026-11-30')).inForce).toBe(true);
});
it('uses the Sydney date, not UTC', () => {
  // 00:30 on 1 May in Sydney is still 30 April in UTC.
  expect(seasonStatus(bass, Date.parse('2027-05-01T00:30:00+10:00') / 1000).inForce).toBe(true);
});
it('fills in the dates', () => {
  const st = { start: '2027-06-15', end: '2027-10-01' };
  expect(fillSeason('Streams close {dates}.', st)).toBe('Streams close 15 Jun to 1 Oct 2027.');
  expect(fillSeason('Closed until {end}.', st)).toBe('Closed until 1 Oct.');
});
