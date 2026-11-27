import { initialView } from './initialView';

it('initialView uses the phone location at zoom 13', async () => {
  expect(await initialView(async () => ({ lat: -34.06, lon: 151.13 }))).toEqual({ lat: -34.06, lon: 151.13, zoom: 13 });
});
it('initialView falls back to Sydney when geolocation fails', async () => {
  expect(await initialView(async () => { throw new Error('denied'); })).toEqual({
    lat: -33.87, lon: 151.21, zoom: 10, message: 'Location is off. Showing Sydney.',
  });
});
it('initialView falls back to Sydney when location takes too long', async () => {
  const never = () => new Promise<{ lat: number; lon: number }>(() => {});
  expect(await initialView(never, 20)).toMatchObject({ lat: -33.87, lon: 151.21, zoom: 10 });
});
