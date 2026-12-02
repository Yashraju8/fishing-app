import { fish, trip } from './testing';
import { idbStore, memoryStore, mergeLog, visible } from './store';

it('idb store saves and loads trips and catches', async () => {
  const s = idbStore('t1');
  await s.putTrip(trip());
  await s.putCatch(fish());
  expect(await s.load()).toEqual({ trips: [trip()], catches: [fish()] });
});
it('a put with the same id replaces the record', async () => {
  const s = idbStore('t2');
  await s.putCatch(fish());
  await s.putCatch(fish({ lengthCm: 44, updatedAt: 1 }));
  const { catches } = await s.load();
  expect(catches).toHaveLength(1);
  expect(catches[0].lengthCm).toBe(44);
});
it('memory store behaves the same', async () => {
  const s = memoryStore({ trips: [trip()], catches: [] });
  await s.putCatch(fish());
  expect(await s.load()).toEqual({ trips: [trip()], catches: [fish()] });
});
it('visible drops deleted records', () => {
  const t2 = trip({ id: 't2', deleted: true });
  expect(visible({ trips: [trip(), t2], catches: [fish({ deleted: true })] })).toEqual({ trips: [trip()], catches: [] });
});
it('mergeLog adds new records and newer edits only', () => {
  const a = fish({ id: 'a', updatedAt: 200 });
  const b = fish({ id: 'b' });
  expect(mergeLog({ trips: [], catches: [a] }, { trips: [], catches: [fish({ id: 'a', updatedAt: 100 }), b] })).toEqual({ trips: [], catches: [b] });
  const newer = fish({ id: 'a', updatedAt: 300, lengthCm: 50 });
  expect(mergeLog({ trips: [], catches: [a] }, { trips: [], catches: [newer] }).catches).toEqual([newer]);
});
it('merging the same backup twice writes nothing the second time', () => {
  const current = { trips: [trip()], catches: [fish({ id: 'a' })] };
  const incoming = { trips: [trip({ id: 't9' })], catches: [fish({ id: 'b', tripId: 't9' })] };
  const first = mergeLog(current, incoming);
  const merged = { trips: [...current.trips, ...first.trips], catches: [...current.catches, ...first.catches] };
  expect(mergeLog(merged, incoming)).toEqual({ trips: [], catches: [] });
});
it('a tombstone beats an older live copy', () => {
  const current = { trips: [], catches: [fish({ id: 'a', deleted: true, updatedAt: 300 })] };
  expect(mergeLog(current, { trips: [], catches: [fish({ id: 'a', updatedAt: 100 })] })).toEqual({ trips: [], catches: [] });
});
