import { useEffect, useRef, useState } from 'react';
import { CreditsScreen } from '../photos/CreditsScreen';
import { Photo } from '../photos/Photo';
import { CARDS } from '../species/cards';
import { speciesByKey } from '../species/catalogue';
import { limitFor } from '../species/limits';
import { BASICS, LICENCE } from './basics';
import { KIT, kitTotal } from './kit';
import { KNOTS } from './knots';

const price = ([lo, hi]: [number, number]) => (lo === 0 ? `Up to $${hi}` : `$${lo}–${hi}`);

export function StartScreen({ onClose, onOpenCard, startAt }: { onClose?(): void; onOpenCard?(key: string): void; startAt?: 'guides' }) {
  const [lo, hi] = kitTotal();
  const guides = useRef<HTMLHeadingElement>(null);
  const [credits, setCredits] = useState(false);
  useEffect(() => { if (startAt === 'guides') guides.current?.scrollIntoView?.({ block: 'start' }); }, [startAt]);
  return (
    <aside className="sheet start-sheet" aria-label="Getting started">
      <header className="sheet-head">
        <h2>Getting started</h2>
        {onClose && <button type="button" className="close" onClick={onClose}>Close</button>}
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

        {onOpenCard && (
          <>
            <h3 ref={guides}>Fish guides</h3>
            {(['Saltwater', 'Freshwater'] as const).map(water => (
              <section key={water}>
                <h4 id={`guides-${water}`}>{water}</h4>
                <ul className="guides" aria-labelledby={`guides-${water}`}>
                  {CARDS.filter(c => !!limitFor(c.key)?.fresh === (water === 'Freshwater')).map(c => (
                    <li key={c.key}>
                      <button type="button" aria-label={speciesByKey[c.key].name} onClick={() => onOpenCard(c.key)}>
                        <Photo subject={c.key} name="" size="card" />
                        <span>{speciesByKey[c.key].name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}

        <button type="button" className="linklike accent credits-link" onClick={() => setCredits(true)}>Photo credits</button>
      </div>
      {credits && <CreditsScreen onClose={() => setCredits(false)} />}
    </aside>
  );
}
