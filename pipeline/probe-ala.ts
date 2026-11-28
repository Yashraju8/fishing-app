// One-off check, run in GitHub Actions: which ALA endpoint answers, and how much data is near Yash's spots.
import { ALA_BASES, alaSearchUrl, parseFacet } from './ala';

const SPOTS = { 'Lilli Pilli': [-34.07, 151.13], Blakehurst: [-33.995, 151.118] } as const;
const CARD_NAMES = ['Yellowfin Bream', 'Dusky Flathead', 'Sand Whiting', 'Tailor', 'Luderick', 'Silver Trevally', 'Snapper',
  'Mulloway', 'Tarwhine', 'Leatherjacket', 'Garfish', 'Sea Mullet', 'Yellowtail Scad', 'Southern Calamari', 'Blue Swimmer Crab'];

async function get(url: string) {
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json' } });
    const text = await r.text();
    let json: unknown = null;
    try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: r.status, json, head: text.slice(0, 200) };
  } catch (e) {
    return { status: 0, json: null, head: String(e) };
  }
}

for (const base of ALA_BASES) {
  console.log(`\n===== ${base}`);
  for (const [name, [lat, lon]] of Object.entries(SPOTS)) {
    for (const [label, fq, radius] of [['3 km since 2000', 'year:[2000 TO *]', 3], ['5 km all years', null, 5]] as const) {
      const r = await get(alaSearchUrl(base, { fq: ['class:Actinopterygii', ...(fq ? [fq] : [])], lat, lon, radiusKm: radius, facets: 'common_name', flimit: 40 }));
      const names = parseFacet(r.json, 'common_name');
      const cards = CARD_NAMES.filter(c => names.some(n => n.label.toLowerCase().includes(c.toLowerCase().split(' ').at(-1)!)));
      console.log(`${name} · ${label} · HTTP ${r.status} · total ${(r.json as any)?.totalRecords ?? '?'} · card-ish species ${cards.length}`);
      console.log('  top:', names.slice(0, 20).map(n => `${n.label} (${n.count})`).join('; ') || r.head);
    }
    const m = await get(alaSearchUrl(base, { fq: ['taxon_name:"Acanthopagrus australis"'], lat, lon, radiusKm: 3, facets: 'month', flimit: 12 }));
    console.log(`${name} · bream by month · HTTP ${m.status} ·`, parseFacet(m.json, 'month').map(x => `${x.label}:${x.count}`).join(' ') || m.head);
  }
  const g = await get(alaSearchUrl(base, { fq: ['taxon_name:"Acanthopagrus australis"', 'month:1'], facets: 'point-0.01', flimit: 5 }));
  console.log(`grid facet · HTTP ${g.status} ·`, JSON.stringify(parseFacet(g.json, 'point-0.01')) || g.head);
  const alt = await get(`${base}/occurrences/search?q=Acanthopagrus%20australis&pageSize=0&facets=month&flimit=12`);
  console.log(`free-text q · HTTP ${alt.status} · total ${(alt.json as any)?.totalRecords ?? '?'}`);
}
