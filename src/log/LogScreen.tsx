import { useEffect, useRef, useState } from 'react';
import { HoldButton } from '../ui/HoldButton';
import { useReducedMotion } from '../ui/motion';
import { RollingNumber } from '../ui/RollingNumber';
import { SlidingTabs } from '../ui/SlidingTabs';
import { SwipeRow } from '../ui/SwipeRow';
import { useCollapsed } from '../ui/useCollapsed';
import { NSW_FRESH_LIMITS_URL, NSW_LIMITS_URL } from '../species/limits';
import { backupDue, backupFile, parseBackup, readLastBackup, saveBackup, writeLastBackup } from './backup';
import { catchLabel, catchLine, conditionsLine, lengthRow, pbLine, tripTitle } from './format';
import { useLog } from './LogContext';
import { LogFishSheet } from './LogFishSheet';
import { mergeLog } from './store';
import { bagToday, lengths, personalBests, speciesId, speciesName, spotHistory, whatsWorking, type Count } from './records';
import type { Catch, LogData, Trip } from './types';

const TABS = ['Trips', 'My fish', 'Today', 'What’s working'] as const;
type Tab = (typeof TABS)[number];
const TAB_OPTIONS = TABS.map(t => ({ value: t, label: t }));
const FOLD_MS = 220;

export function LogScreen({ onOpenCard, onLogFish }: { onOpenCard(key: string): void; onLogFish(): void }) {
  const log = useLog();
  const [tab, setTab] = useState<Tab>('Trips');
  const title = useRef<HTMLHeadingElement>(null);
  const collapsed = useCollapsed(title);
  const [editing, setEditing] = useState<{ c: Catch; t: Trip } | null>(null);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [lastBackup, setLastBackup] = useState(readLastBackup);
  const due = log.ready && backupDue(log.data, lastBackup, log.now());

  async function backUp() {
    try {
      const result = await saveBackup(backupFile(log.allRecords(), log.now()));
      if (result === 'cancelled') return;
      const at = { at: log.now() };
      writeLastBackup(at);
      setLastBackup(at);
      setBackupMsg('Backup saved. Keep it in Files or iCloud Drive.');
    } catch {
      setBackupMsg('Couldn’t save the backup. Try again.');
    }
  }
  async function restore(file: File | undefined) {
    if (!file) return;
    try {
      const records = mergeLog(log.allRecords(), parseBackup(await file.text()));
      await log.applyRecords(records);
      setBackupMsg(`Restored: ${records.trips.length} trips and ${records.catches.length} fish added or updated.`);
    } catch (e) {
      setBackupMsg((e as Error).message);
    }
  }
  return (
    <section className="page log-page" aria-label="My log">
      <div className={collapsed ? 'mini-bar show' : 'mini-bar'} aria-hidden="true"><span>My log</span></div>
      <header className="page-head">
        <h2 ref={title}>My log</h2>
      </header>
      <div className="sheet-body">
        {due && (
          <div className="backup-reminder">
            <p>Back up your log: it only lives on this phone.</p>
            <button type="button" className="mini" onClick={backUp}>Back up now</button>
          </div>
        )}
        <div className="btns"><button type="button" className="primary" onClick={onLogFish}>Log a fish</button></div>
        <SlidingTabs<Tab> label="Log view" role="radiogroup" options={TAB_OPTIONS} value={tab} onChange={setTab} />
        {tab === 'Trips' && <Trips d={log.data} onEdit={(c, t) => setEditing({ c, t })} />}
        {tab === 'My fish' && <MyFish d={log.data} onOpenCard={onOpenCard} />}
        {tab === 'Today' && <Today d={log.data} now={log.now()} />}
        {tab === 'What’s working' && <Working d={log.data} />}
        <div className="backup">
          <div className="btns">
            <button type="button" onClick={backUp}>Back up</button>
            <label className="btn file-btn">Restore
              <input type="file" accept="application/json,.json" aria-label="Restore from a backup file"
                onChange={e => { restore(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
          </div>
          {backupMsg && <p role="status" className="note">{backupMsg}</p>}
        </div>
      </div>
      {editing && <LogFishSheet place={editing.t.place} edit={editing.c} onClose={() => setEditing(null)} />}
    </section>
  );
}

function Trips({ d, onEdit }: { d: LogData; onEdit(c: Catch, t: Trip): void }) {
  const log = useLog();
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const reduced = useReducedMotion();
  const [leaving, setLeaving] = useState<Set<string>>(new Set());
  // Deletes waiting for their row to fold shut; if this view closes first, they happen straight away.
  const pending = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const deleteCatch = useRef(log.deleteCatch);
  deleteCatch.current = log.deleteCatch;
  useEffect(() => () => {
    for (const [id, t] of pending.current) { clearTimeout(t); deleteCatch.current(id); }
    pending.current.clear();
  }, []);
  /** The row folds shut, then the fish is deleted (at once with Reduce Motion). */
  const remove = (id: string) => {
    if (reduced) return void log.deleteCatch(id);
    if (pending.current.has(id)) return;
    setLeaving(l => new Set(l).add(id));
    pending.current.set(id, setTimeout(() => { pending.current.delete(id); log.deleteCatch(id); }, FOLD_MS));
  };
  const trips = [...d.trips].sort((a, b) => b.start - a.start);
  if (!trips.length) return <p className="note">No trips yet. Tap Start fishing on a spot, or Log a fish.</p>;
  return (
    <ul className="log-list">
      {trips.map(t => {
        const fish = d.catches.filter(c => c.tripId === t.id).sort((a, b) => a.at - b.at);
        return (
          <li key={t.id} className="log-card">
            {renaming?.id === t.id ? (
              <form className="rename" onSubmit={e => { e.preventDefault(); log.renameTrip(t.id, renaming.name); setRenaming(null); }}>
                <input aria-label="Place name" value={renaming.name} onChange={e => setRenaming({ id: t.id, name: e.target.value })} />
                <button type="submit">Save name</button>
              </form>
            ) : <h3>{tripTitle(t)}</h3>}
            <p className="note">{conditionsLine(t.startConditions)}</p>
            {fish.length ? (
              <ul className="fish-rows">
                {fish.map(c => {
                  const name = speciesName(speciesId(c), d);
                  return (
                    <SwipeRow key={c.id} label={catchLabel(c, name)} className={leaving.has(c.id) ? 'leaving' : undefined}
                      actions={[{ label: 'Edit', onClick: () => onEdit(c, t) }, { label: 'Delete', danger: true, onClick: () => remove(c.id) }]}>
                      <span>{catchLine(c, name)}</span>
                    </SwipeRow>
                  );
                })}
              </ul>
            ) : <p>No fish</p>}
            <div className="row-actions">
              <button type="button" className="mini" onClick={() => setRenaming({ id: t.id, name: t.place.name })}>Rename</button>
              <HoldButton className="mini danger" onConfirm={() => log.deleteTrip(t.id)}>Hold to delete trip</HoldButton>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function placeOf(d: LogData, c: Catch): string {
  return d.trips.find(t => t.id === c.tripId)?.place.name ?? 'Unknown place';
}

function MyFish({ d, onOpenCard }: { d: LogData; onOpenCard(key: string): void }) {
  const ids = [...new Set(d.catches.map(speciesId))];
  if (!ids.length) return <p className="note">No fish logged yet.</p>;
  const pbs = personalBests(d);
  const rows = ids.map(id => ({ id, name: speciesName(id, d), list: lengths(d, id) }))
    .sort((a, b) => b.list.length - a.list.length || a.name.localeCompare(b.name));
  return (
    <ul className="log-list">
      {rows.map(r => {
        const title = `${r.name} · ${r.list.length} caught`;
        const pb = pbs.get(r.id);
        return (
          <li key={r.id} className="log-card">
            {r.id.startsWith('other:') ? <h3>{title}</h3>
              : <h3><button type="button" className="linklike" onClick={() => onOpenCard(r.id)}>{title}</button></h3>}
            {pb && <PbLine text={pbLine(pb, placeOf(d, pb))} cm={pb.lengthCm} />}
            <ul className="fish-rows">{r.list.map(c => <li key={c.id}>{lengthRow(c, placeOf(d, c))}</li>)}</ul>
          </li>
        );
      })}
    </ul>
  );
}

/** The PB with its length rolling in; VoiceOver reads the whole line. */
function PbLine({ text, cm }: { text: string; cm: number | null }) {
  if (cm == null) return <p className="pb">{text}</p>;
  const rest = text.replace(/^PB\s[\d.]+\scm/, '');
  return (
    <p className="pb">
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true"><span className="pb-tag">PB</span> <RollingNumber value={String(cm)} label={`${cm} cm`} /> cm{rest}</span>
    </p>
  );
}

function Today({ d, now }: { d: LogData; now: number }) {
  const rows = bagToday(d, now);
  const fresh = rows.some(r => r.fresh), salt = rows.some(r => !r.fresh);
  return (
    <div className="log-card today">
      {rows.length ? (
        <ul className="bag-tiles">
          {rows.map(r => {
            const name = `${r.label[0].toUpperCase()}${r.label.slice(1)}`;
            return (
              <li key={r.label} aria-label={`${name} ${r.kept} of ${r.bag}`} className={r.kept >= r.bag ? 'bag-tile at-limit' : 'bag-tile'}>
                <span className="bag-name">{name}</span>
                <span className="bag-count"><RollingNumber value={String(r.kept)} /> <span className="bag-of">of {r.bag}</span></span>
              </li>
            );
          })}
        </ul>
      ) : <p>No fish kept today</p>}
      <p className="note">Only kept fish count. Released fish don’t.</p>
      {(salt || !fresh) && <a href={NSW_LIMITS_URL} target="_blank" rel="noreferrer">Official NSW limits</a>}
      {fresh && <a href={NSW_FRESH_LIMITS_URL} target="_blank" rel="noreferrer">Official NSW freshwater limits</a>}
    </div>
  );
}

const line = (label: string, counts: Count[]) => (counts.length ? `${label}: ${counts.map(c => `${c.label} ${c.n}`).join(', ')}` : null);

function Working({ d }: { d: LogData }) {
  const ids = [...new Set(d.catches.map(speciesId))];
  const rows = ids.map(id => ({ id, name: speciesName(id, d), w: whatsWorking(d, id) })).filter(r => r.w);
  const spots = spotHistory(d);
  return (
    <>
      {rows.length ? rows.map(({ id, name, w }) => (
        <section key={id} aria-label={name} className="log-card">
          <h3>{name}</h3>
          {[line('Tide', w!.tide), line('Time', w!.timeOfDay), line('Bait', w!.bait), line('Spot', w!.place)].filter(Boolean).map(l => <p key={l}>{l}</p>)}
        </section>
      )) : <p className="note">Log 3 of a fish to see what’s working for it.</p>}
      {spots.length > 0 && (
        <section aria-label="Spots" className="log-card">
          <h3>Spots</h3>
          {spots.map(s => <p key={s.place}>{`${s.place}: ${s.withFish} of ${s.trips} trips with fish`}</p>)}
        </section>
      )}
    </>
  );
}
