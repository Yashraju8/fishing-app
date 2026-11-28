import type { EatingArea } from '../zones/eatingAdvice';

const HARBOUR_URL = 'https://www.foodauthority.nsw.gov.au/consumer/special-care-foods/sydney-harbour-seafood';
const PFAS_URL = 'https://www.epa.nsw.gov.au/Your-environment/Chemicals/PFAS-in-NSW/nsw-government-pfas-investigation-program/Botany-Bay-area/Botany-Bay-and-Georges-River';

// NSW EPA precautionary PFAS advice: most serves a week of one species (children 2–6 / everyone else).
const GEORGES = ['Dusky flathead 1 / 2', 'Estuary perch 1 / 2', 'Mulloway 1 / 1', 'Silver trevally 1 / 3', 'Sea mullet 2 / 4', 'Luderick 4 / no limit'];
const BOTANY = ['Mulloway 1 / 2', 'Estuary perch 2 / 5', 'Silver trevally 3 / 5', 'Tailor 3 / 6', 'Dusky flathead 3 / no limit', 'Luderick 6 / no limit'];
const SERVES_NOTE = 'A serve is 150 g (75 g for children). The numbers assume one of these species a week. Avoid offal.';

function Pfas({ where, serves, extra }: { where: string; serves: string[]; extra?: string }) {
  return (
    <>
      <p className="zone-text">Eat less of some fish from here. NSW PFAS advice for {where}, most serves a week (children 2–6 / everyone else):</p>
      <ul className="serves">{serves.map(s => <li key={s}>{s}</li>)}</ul>
      {extra && <p className="zone-note">{extra}</p>}
      <p className="zone-note">{SERVES_NOTE} Yellowfin bream, sand whiting, yellowfin leatherjackets, squid and blue swimmer crabs were tested and need no advice.</p>
      <a href={PFAS_URL} target="_blank" rel="noreferrer">Official eating advice</a>
    </>
  );
}

export function EatingBanner({ area }: { area: EatingArea }) {
  if (area === 'west') {
    return (
      <div className="zone-banner eat-red">
        <p className="zone-text">Don't eat fish or crabs caught here. NSW advice: seafood from Sydney Harbour west of the Harbour Bridge should not be eaten. Release your catch.</p>
        <a href={HARBOUR_URL} target="_blank" rel="noreferrer">Official eating advice</a>
      </div>
    );
  }
  if (area === 'east') {
    return (
      <div className="zone-banner zone-amber">
        <p className="zone-text">Eat only small amounts. NSW advice for seafood caught east of the Harbour Bridge: generally no more than 150 g a month.</p>
        <a href={HARBOUR_URL} target="_blank" rel="noreferrer">Official eating advice</a>
      </div>
    );
  }
  return (
    <div className="zone-banner zone-amber">
      {area === 'georges'
        ? <Pfas where="the Georges River from Rabaul Rd boat ramp to Tom Ugly’s Bridge" serves={GEORGES} />
        : <Pfas where="Botany Bay and the Georges River below Tom Ugly’s Bridge" serves={BOTANY}
            extra="Australian salmon: catch and release. If you eat it, at most 1 serve a fortnight for children 2–6, and 2 for everyone else." />}
    </div>
  );
}
