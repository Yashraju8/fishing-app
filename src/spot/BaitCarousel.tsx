import { useState } from 'react';
import { baitByKey } from '../photos/baits';
import { Photo } from '../photos/Photo';
import { cardByKey } from '../species/cards';
import { speciesByKey } from '../species/catalogue';

/** "Baits for {fish}": photo tiles of the baits on that fish's card, with a picker for the other card fish here. */
export function BaitCarousel({ fishKeys }: { fishKeys: string[] }) {
  const fish = fishKeys.filter(k => cardByKey[k]);
  const [chosen, setChosen] = useState(fish[0]);
  if (!fish.length) return null;
  const key = fish.includes(chosen) ? chosen : fish[0];
  const name = speciesByKey[key]?.name ?? key;
  return (
    <section className="baits" aria-labelledby="baits-h">
      <h3 id="baits-h" className="sec-title">{`Baits for ${name}`}</h3>
      {fish.length > 1 && (
        <div className="chips" role="radiogroup" aria-label="Fish for baits">
          {fish.map(k => (
            <button key={k} type="button" role="radio" aria-checked={k === key} className={k === key ? 'chip on' : 'chip'} onClick={() => setChosen(k)}>
              {speciesByKey[k]?.name ?? k}
            </button>
          ))}
        </div>
      )}
      <ul className="carousel bait-cards">
        {cardByKey[key].baits.map(b => (
          <li key={b} className="bait-card">
            <Photo subject={b} name={baitByKey[b].name} size="card" />
            <span data-testid="bait">{baitByKey[b].name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
