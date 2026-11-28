import { cond } from '../spot/testing';
import { pressureTrend, readout } from './readout';
import { cond48, row, T0 } from './testing';

const H = 3600;

it('readout gives every value for the hour', () => {
  const c = cond({ hours: [row(T0 + 12 * H, { tempC: 22.3, rainMm: 1.1, windKmh: 15, windDirDeg: 22, gustKmh: 27, tideM: 0.31 }), row(T0 + 13 * H, { tideM: 0.4 })] });
  expect(readout(c, 0)).toBe('8 pm · 22 °C · rain 1.1 mm · wind 15 km/h NNE, gusts 27 · tide 0.31 m rising');
});
it('readout says falling when the next hour is lower', () => {
  const c = cond({ hours: [row(T0, { tideM: 0.5 }), row(T0 + H, { tideM: 0.2 })] });
  expect(readout(c, 0)).toMatch(/tide 0.50 m falling$/);
});
it('readout leaves out the tide without sea data', () => {
  const c = cond({ seaPoint: null, hours: [row(T0, { tideM: null })] });
  expect(readout(c, 0)).toBe('8 am · 22 °C · rain 0 mm · wind 12 km/h NE, gusts 20');
});
it('pressure trend over the next 3 hours', () => {
  expect(pressureTrend(cond48(), 0)).toBe('falling 0.9 in 3 h');
  expect(pressureTrend(cond48(), 20)).toBe('steady');
  expect(pressureTrend(cond48(), 13)).toBe('steady');
  const rising = cond({ hours: [0, 1, 2, 3].map(i => row(T0 + i * H, { pressureHpa: 1008 + i * 0.4 })) });
  expect(pressureTrend(rising, 0)).toBe('rising 1.2 in 3 h');
});
