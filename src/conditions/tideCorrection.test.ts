import { tideCorrection } from './tideCorrection';

it('Lilli Pilli (Port Hacking) gets +30 min', () => {
  expect(tideCorrection(-34.0695, 151.1301)).toMatchObject({ offsetMin: 30 });
});
it('Blakehurst (Georges River) gets +30 min', () => {
  expect(tideCorrection(-33.9959, 151.1177)).toMatchObject({ offsetMin: 30 });
});
it('Botany Bay gets +30 min', () => {
  expect(tideCorrection(-33.98, 151.19)).toMatchObject({ offsetMin: 30 });
});
it('places outside Sydney estuaries get no correction', () => {
  expect(tideCorrection(-32.92, 151.78)).toBeNull();   // Newcastle
  expect(tideCorrection(-33.85, 151.27)).toBeNull();   // Sydney Harbour heads, not checked
});
