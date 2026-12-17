import { useState } from 'react';
import { CreditsScreen } from '../photos/CreditsScreen';
import { BackButton } from '../ui/BackButton';
import { useSwipeBackPage } from '../ui/useSwipeBackPage';
import { BASICS, LICENCE } from './basics';
import { KIT, kitTotal } from './kit';
import { KNOTS } from './knots';

const price = ([lo, hi]: [number, number]) => (lo === 0 ? `Up to $${hi}` : `$${lo}–${hi}`);

/** Getting started: a page of the Guides tab (Phase 6), with Back to the fish grid. */
export function StartScreen({ onClose }: { onClose(): void }) {
  const [lo, hi] = kitTotal();
  const [credits, setCredits] = useState(false);
  const page = useSwipeBackPage<HTMLElement>(onClose);
  return (
    <aside ref={page} className="sheet start-sheet" aria-label="Getting started">
      <header className="sheet-head">
        <BackButton onClick={onClose} />
        <h2>Getting started</h2>
      </header>
      <div className="sheet-body">
        <h3>Your starter kit</h3>
        <p><strong>About ${lo}–${hi} in total</strong></p>
        <p className="note">Every bait rig on the fish cards uses only this kit, unless it says “extra gear”.</p>
        <ul className="kit">
          {KIT.map(k => (
            <li key={k.item}>
              <p><strong>{k.item}</strong> · {price(k.priceAud)}</p>
              <p>Ask for: {k.askFor}</p>
              <p className="note">{k.why}</p>
            </li>
          ))}
        </ul>

        <h3>Knots</h3>
        {KNOTS.map(k => (
          <section key={k.key} className="knot">
            <h4>{k.name}</h4>
            <p className="note">{k.usedFor}</p>
            <ol className="steps">
              {k.steps.map((s, i) => <li key={i}><p>{s.text}</p><s.Diagram /></li>)}
            </ol>
          </section>
        ))}

        <h3>Fishing licence</h3>
        <p>{LICENCE.text}</p>
        <a href={LICENCE.url} target="_blank" rel="noreferrer">Buy a fishing licence (Service NSW)</a>

        <h3>Basics</h3>
        {BASICS.map(b => (
          <section key={b.title}>
            <h4>{b.title}</h4>
            <p>{b.text}</p>
          </section>
        ))}

        <button type="button" className="linklike accent credits-link" onClick={() => setCredits(true)}>Photo credits</button>
      </div>
      {credits && <CreditsScreen onClose={() => setCredits(false)} />}
    </aside>
  );
}
