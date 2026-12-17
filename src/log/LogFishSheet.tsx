import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { BAITS, baitByKey } from '../photos/baits';
import { cardByKey } from '../species/cards';
import { SPECIES } from '../species/catalogue';
import { limitFor, limitsUrl, NSW_LIMITS_URL } from '../species/limits';
import { RollingNumber } from '../ui/RollingNumber';
import { Burst } from '../ui/Burst';
import { useReducedMotion } from '../ui/motion';
import { Tick } from '../ui/Tick';
import { lengthWarning, searchFish } from './fishSearch';
import { useLog, type CatchInput } from './LogContext';
import { weightText } from './weights';
import type { Catch, CatchBait, Place } from './types';

const BY_NAME = [...SPECIES].sort((a, b) => a.name.localeCompare(b.name));
const isFresh = (key: string) => !!limitFor(key)?.fresh;

/** Guide baits first, then the rest, then Lure. */
function baitOrder(species: string): CatchBait[] {
  const first = cardByKey[species]?.baits ?? [];
  return [...first, ...BAITS.map(b => b.key).filter(k => !first.includes(k)), 'lure'];
}
const baitName = (b: CatchBait) => (b === 'lure' ? 'Lure' : baitByKey[b].name);

function lengthHint(species: string): string | null {
  const l = limitFor(species);
  if (!l || l.legalLengthCm == null) return null;
  const word = species === 'bscrab' ? 'width' : 'length';
  return `Legal ${word} ${l.legalLengthCm}${l.maxLengthCm ? `–${l.maxLengthCm}` : ''} cm`;
}

/** Log a fish at `place`, or edit one already logged. */
export function LogFishSheet({ place, onClose, edit }: { place: Place; onClose(): void; edit?: Catch }) {
  const log = useLog();
  const recent = useMemo(() => {
    const keys: string[] = [];
    for (const c of [...log.data.catches].sort((a, b) => b.at - a.at)) {
      if (c.species !== 'other' && !keys.includes(c.species)) keys.push(c.species);
    }
    return keys.slice(0, 5);
  }, [log.data.catches]);

  const [species, setSpecies] = useState(edit?.species ?? recent[0] ?? '');
  const [otherName, setOtherName] = useState(edit?.otherName ?? '');
  const [length, setLength] = useState(edit?.lengthCm != null ? String(edit.lengthCm) : '');
  const [chosenKept, setKept] = useState<boolean | null>(edit?.kept ?? null);
  // Pest fish start on Kept until Yash picks Kept or Released himself.
  const kept = chosenKept ?? !!limitFor(species)?.pest;
  const [bait, setBait] = useState<CatchBait | null>(edit?.bait ?? null);
  const [note, setNote] = useState(edit?.note ?? '');
  const [saved, setSaved] = useState<string[] | null>(null);
  const reduced = useReducedMotion();
  const [query, setQuery] = useState('');
  const found = searchFish(query).slice(0, 6);
  const nameOf = (k: string) => SPECIES.find(s => s.key === k)?.name ?? k;
  const lengthN = parseFloat(length);
  const weight = species && species !== 'other' ? weightText(species, Number.isFinite(lengthN) ? lengthN : null) : null;
  const warn = lengthWarning(length);

  const baits = species ? baitOrder(species) : [];
  const chosenBait = bait && baits.includes(bait) ? bait : baits[0];
  const canSave = Boolean(species) && (species !== 'other' || otherName.trim() !== '');
  const lengthLabel = species === 'bscrab' ? 'Shell width (cm)' : 'Length (cm)';
  const hint = species ? lengthHint(species) : null;

  async function save() {
    const n = parseFloat(length);
    const input: CatchInput = {
      species, lengthCm: Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null, kept, bait: chosenBait,
      ...(species === 'other' ? { otherName: otherName.trim() } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    if (edit) {
      const { otherName: _o, note: _n, ...rest } = edit;
      await log.updateCatch({ ...rest, ...input });
      onClose();
      return;
    }
    setSaved(await log.logCatch(input, place));
  }

  // Every message but a PB is a rule, so it gets the official page.
  const limitMsg = saved?.some(m => !/^(First|New) PB:/.test(m));
  const limit = limitFor(species);
  // Sheets are positioned against the app, so the form is drawn at app level wherever it's opened from.
  return createPortal(
    <aside className="sheet log-fish-sheet" role="dialog" aria-label={edit ? 'Edit fish' : 'Log a fish'}>
      <header className="sheet-head">
        <div>
          <h2>{edit ? 'Edit fish' : 'Log a fish'}</h2>
          <p className="sub">{place.name}</p>
        </div>
        <button type="button" className="close" onClick={onClose}>Close</button>
      </header>
      <div className="sheet-body">
        {saved ? (
          <div className="saved">
            <div className="tick-wrap">
              <Tick />
              {!reduced && saved.some(m => /^(First|New) PB:/.test(m)) && <Burst />}
            </div>
            <div role="status">
              {saved.length ? <ul>{saved.map(m => <li key={m}>{m}</li>)}</ul> : <p>Saved.</p>}
            </div>
            {limitMsg && <p><a href={limit ? limitsUrl(limit) : NSW_LIMITS_URL} target="_blank" rel="noreferrer">{limit?.fresh ? 'Official NSW freshwater limits' : 'Official NSW limits'}</a></p>}
            <div className="btns">
              <button type="button" onClick={() => { setSaved(null); setLength(''); setNote(''); }}>Log another</button>
              <button type="button" className="primary" onClick={onClose}>Done</button>
            </div>
          </div>
        ) : (
          <form className="log-form" onSubmit={e => { e.preventDefault(); if (canSave) save(); }}>
            <input type="search" className="fish-search" aria-label="Find a fish" placeholder="Find a fish: flatty, kingie, bream…"
              value={query} onChange={e => setQuery(e.target.value)} />
            {found.length > 0 && (
              <div className="fish-results">
                {found.map(k => (
                  <button key={k} type="button" className={k === species ? 'chip on' : 'chip'} onClick={() => { setSpecies(k); setQuery(''); }}>{nameOf(k)}</button>
                ))}
              </div>
            )}
            {query.trim() !== '' && found.length === 0 && <p className="note">No fish by that name. Pick one below, or Other.</p>}
            <label>Fish
              <select value={species} onChange={e => setSpecies(e.target.value)}>
                {!species && <option value="">Choose a fish</option>}
                {recent.length > 0 && (
                  <optgroup label="Recent">{recent.map(k => <option key={`r-${k}`} value={k}>{cardByKey[k] ? SPECIES.find(s => s.key === k)!.name : k}</option>)}</optgroup>
                )}
                {(['Saltwater fish', 'Freshwater fish'] as const).map(label => (
                  <optgroup key={label} label={label}>
                    {BY_NAME.filter(s => !recent.includes(s.key) && isFresh(s.key) === (label === 'Freshwater fish')).map(s => <option key={s.key} value={s.key}>{s.name}</option>)}
                  </optgroup>
                ))}
                <option value="other">Other…</option>
              </select>
            </label>
            {species === 'other' && <label>Fish name<input value={otherName} onChange={e => setOtherName(e.target.value)} /></label>}
            <label>{lengthLabel}
              <input type="number" inputMode="decimal" min="1" step="0.5" value={length} onChange={e => setLength(e.target.value)} />
            </label>
            {warn && <p className="length-warn" role="status">{warn}</p>}
            {weight && <p className="live-weight"><RollingNumber value={weight} label={weight.replace(/\s/g, ' ')} /></p>}
            {hint && <p className="note">{hint}</p>}
            <div className={`segmented switch ${kept ? 'is-left' : 'is-right'}`} role="radiogroup" aria-label="Kept or released">
              <span className="knob" aria-hidden="true" />
              <label className={kept ? 'chip on' : 'chip'}><input type="radio" name="kept" checked={kept} onChange={() => setKept(true)} />Kept</label>
              <label className={!kept ? 'chip on' : 'chip'}><input type="radio" name="kept" checked={!kept} onChange={() => setKept(false)} />Released</label>
            </div>
            {species && (
              <div className="bait-chips" role="radiogroup" aria-label="Bait">
                {baits.map(b => (
                  <label key={b} className={b === chosenBait ? 'chip on' : 'chip'}>
                    <input type="radio" name="bait" aria-label={baitName(b)} checked={b === chosenBait} onChange={() => setBait(b)} />{baitName(b)}
                  </label>
                ))}
              </div>
            )}
            <label>Note (optional)<input value={note} onChange={e => setNote(e.target.value)} placeholder="pink soft plastic" /></label>
            <div className="btns save-bar"><button type="submit" className="primary" disabled={!canSave}>Save</button></div>
          </form>
        )}
      </div>
    </aside>,
    document.querySelector('.app') ?? document.body,
  );
}
