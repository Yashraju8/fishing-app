import { backupDue, backupFile, BACKUP_KIND, parseBackup, readLastBackup, writeLastBackup } from './backup';
import { fish, T, trip } from './testing';

const D = 86_400;
const data = { trips: [trip(), trip({ id: 'gone', deleted: true })], catches: [fish()] };

it('a backup round-trips through parseBackup, tombstones included', async () => {
  const f = backupFile(data, T);
  expect(f.name).toBe('fishing-log-2026-12-06.json');
  expect(parseBackup(await f.text())).toEqual(data);
});
it('wrong file and newer version give plain errors', () => {
  expect(() => parseBackup('not json')).toThrow('This isn’t a catch log backup.');
  expect(() => parseBackup(JSON.stringify({ kind: 'other', version: 1, trips: [], catches: [] }))).toThrow('This isn’t a catch log backup.');
  expect(() => parseBackup(JSON.stringify({ kind: BACKUP_KIND, version: 2, trips: [], catches: [] }))).toThrow('This backup is from a newer version of the app.');
});
it('never backed up: due after 14 days from the first entry, or at 10 fish', () => {
  const one = { trips: [trip()], catches: [fish()] };
  expect(backupDue({ trips: [], catches: [] }, null, T + 30 * D)).toBe(false);
  expect(backupDue(one, null, T + 13 * D)).toBe(false);
  expect(backupDue(one, null, T + 14 * D)).toBe(true);
  const nine = { trips: [trip()], catches: Array.from({ length: 9 }, (_, i) => fish({ id: `c${i}` })) };
  expect(backupDue(nine, null, T + D)).toBe(false);
  expect(backupDue({ ...nine, catches: [...nine.catches, fish({ id: 'c9' })] }, null, T + D)).toBe(true);
});
it('after a backup: due at 10 new fish, or 14 days with something new', () => {
  const last = { at: T + D };
  const old = { trips: [trip()], catches: [fish()] };
  expect(backupDue(old, last, T + 30 * D)).toBe(false); // nothing new since the backup
  const newer = { trips: [...old.trips, trip({ id: 't2', start: T + 2 * D, updatedAt: (T + 2 * D) * 1000 })], catches: old.catches };
  expect(backupDue(newer, last, T + 14 * D)).toBe(false);
  expect(backupDue(newer, last, T + 15 * D)).toBe(true);
  const ten = { trips: old.trips, catches: Array.from({ length: 10 }, (_, i) => fish({ id: `n${i}`, at: T + 2 * D, updatedAt: (T + 2 * D) * 1000 })) };
  expect(backupDue(ten, last, T + 3 * D)).toBe(true);
});
it('the last backup time is remembered', () => {
  expect(readLastBackup()).toBeNull();
  writeLastBackup({ at: T });
  expect(readLastBackup()).toEqual({ at: T });
});
