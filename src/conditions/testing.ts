// Test helpers: fake Open-Meteo responses.
export const NOW = Date.UTC(2026, 10, 27, 0, 0) ; // 27 Nov 2026 11:00 Sydney
const T0 = NOW / 1000 - 72 * 3600;
const hoursFrom = (start: number, n: number) => Array.from({ length: n }, (_, i) => start + i * 3600);

export function marineResponse(seaLevel: (number | null)[] | null) {
  const time = hoursFrom(NOW / 1000, 72);
  const sl = seaLevel ?? time.map(() => null);
  return {
    utc_offset_seconds: 39600,
    hourly: {
      time,
      sea_level_height_msl: sl,
      wave_height: time.map(() => (seaLevel ? 1.2 : null)),
      swell_wave_height: time.map(() => (seaLevel ? 1.0 : null)),
      swell_wave_period: time.map(() => (seaLevel ? 11 : null)),
      swell_wave_direction: time.map(() => (seaLevel ? 135 : null)),
      sea_surface_temperature: time.map(() => (seaLevel ? 21.4 : null)),
    },
  };
}

const sineTide = () => hoursFrom(NOW / 1000, 72).map(t => Math.round(Math.sin(((t - NOW / 1000) / 3600) * (2 * Math.PI / 12.42)) * 100) / 100);

/** Marine fetch mock: one response per candidate; only the listed candidate indexes have sea data. */
export function marineMock({ nonNullIndexes }: { nonNullIndexes: number[] }) {
  return (async () => ({
    ok: true, status: 200,
    json: async () => Array.from({ length: 33 }, (_, i) => marineResponse(nonNullIndexes.includes(i) ? sineTide() : null)),
  })) as unknown as typeof fetch;
}

/** Routes weather vs marine URLs. Past hours get pastRainMm in order (latest last), future hours futureRainMm. */
export function bothMock({ pastRainMm = [], futureRainMm = [] }: { pastRainMm?: number[]; futureRainMm?: number[] }) {
  const time = hoursFrom(T0, 72 + 72);
  const nowIdx = 72;
  const precipitation = time.map((_, i) =>
    i < nowIdx ? (pastRainMm[i - (nowIdx - pastRainMm.length)] ?? 0) : (futureRainMm[i - nowIdx] ?? 0));
  const weather = {
    utc_offset_seconds: 39600,
    hourly: {
      time, precipitation,
      temperature_2m: time.map(() => 21),
      apparent_temperature: time.map(() => 20),
      pressure_msl: time.map(() => 1012.3),
      weather_code: time.map(() => 61),
      cloud_cover: time.map(() => 80),
      wind_speed_10m: time.map(() => 18),
      wind_gusts_10m: time.map(() => 27),
      wind_direction_10m: time.map(() => 157),
    },
  };
  return (async (url: string) => ({
    ok: true, status: 200,
    json: async () => (String(url).includes('marine-api')
      ? Array.from({ length: 33 }, (_, i) => marineResponse(i === 0 ? sineTide() : null))
      : weather),
  })) as unknown as typeof fetch;
}
