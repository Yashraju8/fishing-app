// Finds freely licensed photo candidates for every fish and bait on Wikimedia Commons.
// Run on GitHub Actions (the dev sandbox can't reach Commons):
//   probe.yml with script=pipeline/photos.ts → artifact probe-out/photos/<key>-<n>.jpg + candidates.json
// Candidates are then checked by eye and picked with pipeline/pick-photos.ts.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Meta = Record<string, { value?: string } | undefined>;

/** CC0, CC BY, CC BY-SA (any version) and public domain only; never NC or ND. */
export function allowedLicence(short: string): boolean {
  const s = (short ?? '').toLowerCase().replace(/-/g, ' ').trim();
  if (!s) return false;
  if (/\bnc\b|\bnd\b|non ?commercial|no ?deriv/.test(s)) return false;
  return /^(cc0\b|cc zero\b|public domain\b|pd\b|cc by\b)/.test(s);
}

const stripHtml = (v: string | undefined) => (v ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

export function creditOf(meta: Meta): { credit: string; licence: string } {
  const credit = stripHtml(meta.Artist?.value) || stripHtml(meta.Credit?.value) || 'Unknown author';
  return { credit: credit.replace(/^User:/, '').slice(0, 120), licence: stripHtml(meta.LicenseShortName?.value) };
}

/** Commons search terms per subject: scientific name first, then a plain-words fallback. */
const FISH: Record<string, string[]> = {
  ybream: ['Acanthopagrus australis'],
  dflat: ['Platycephalus fuscus'],
  swhiting: ['Sillago ciliata'],
  tailor: ['Pomatomus saltatrix'],
  luderick: ['Girella tricuspidata'],
  strev: ['Pseudocaranx georgianus', 'Pseudocaranx dentex'],
  snapper: ['Pagrus auratus', 'Chrysophrys auratus fish', 'Australasian snapper'],
  mulloway: ['Argyrosomus japonicus'],
  tarwhine: ['Rhabdosargus sarba'],
  ljacket: ['Meuschenia trachylepis', 'Meuschenia freycineti', 'Monacanthus chinensis'],
  gar: ['Hyporhamphus australis', 'Hyporhamphus melanochir'],
  mullet: ['Mugil cephalus'],
  yscad: ['Trachurus novaezelandiae'],
  squid: ['Sepioteuthis australis', 'Sepioteuthis lessoniana'],
  bscrab: ['Portunus armatus', 'Portunus pelagicus'],
  salmon: ['Arripis trutta'],
  king: ['Seriola lalandi'],
  twhiting: ['trumpeter whiting', 'Sillago maculata fish', 'Sillago maculata'],
  bsflat: ['bluespotted flathead', 'Platycephalus caeruleopunctatus'],
  flounder: ['Pseudorhombus arsius', 'Pseudorhombus jenynsii'],
  drummer: ['rock blackfish', 'Girella elevata'],
};
const BAIT: Record<string, string[]> = {
  prawn: ['Penaeus plebejus', 'Melicertus plebejus', 'Metapenaeus macleayi', 'raw prawns'],
  nipper: ['Trypaea australiensis', 'ghost shrimp Callianassidae'],
  worm: ['beach worm Australonuphis', 'bloodworm bait', 'polychaete worm'],
  pilchard: ['Sardinops sagax', 'pilchards'],
  whitebait: ['Hyperlophus vittatus', 'sandy sprat', 'whitebait fish'],
  squidstrip: ['raw squid', 'squid tubes'],
  fishstrip: ['raw fish fillet', 'fish fillet'],
  bread: ['white bread slice', 'white bread'],
  weed: ['Ulva intestinalis', 'Enteromorpha'],
  livebait: ['Mugil cephalus juvenile', 'juvenile mullet'],
  frames: ['fish frame', 'fish head bones', 'fish heads'],
};

interface Candidate { n: number; title: string; sourceUrl: string; credit: string; licence: string; width: number; height: number }

const UA = 'fishing-app/1.0 (https://github.com/Yashraju8/fishing-app; photo credits shown in app)';
const API = 'https://commons.wikimedia.org/w/api.php';

async function search(term: string): Promise<any[]> {
  const q = new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrlimit: '20', gsrsearch: term,
    prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size', iiurlwidth: '800',
  });
  const res = await fetch(`${API}?${q}`, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Commons search failed ${res.status} for ${term}`);
  const json = await res.json();
  return Object.values(json.query?.pages ?? {}).sort((a: any, b: any) => a.index - b.index);
}

async function main() {
  const out = join('probe-out', 'photos');
  mkdirSync(out, { recursive: true });
  const all: Record<string, Candidate[]> = {};
  const only = process.argv.slice(2); // optional: just these subjects
  for (const [key, terms] of Object.entries({ ...FISH, ...BAIT })) {
    if (only.length && !only.includes(key)) continue;
    const picked: Candidate[] = [];
    const seen = new Set<string>();
    for (const term of terms) {
      if (picked.length >= 6) break;
      let pages: any[] = [];
      try { pages = await search(term); } catch (e) { console.log(String(e)); continue; }
      for (const p of pages) {
        if (picked.length >= 6) break;
        const ii = p.imageinfo?.[0];
        if (!ii || seen.has(p.title)) continue;
        seen.add(p.title);
        if (!['image/jpeg', 'image/png'].includes(ii.mime) || ii.width < 500) continue;
        const { credit, licence } = creditOf(ii.extmetadata ?? {});
        if (!allowedLicence(licence)) continue;
        const img = await fetch(ii.thumburl, { headers: { 'User-Agent': UA } });
        if (!img.ok) continue;
        const n = picked.length + 1;
        writeFileSync(join(out, `${key}-${n}.jpg`), Buffer.from(await img.arrayBuffer()));
        picked.push({ n, title: p.title, sourceUrl: ii.descriptionurl, credit, licence, width: ii.width, height: ii.height });
      }
    }
    all[key] = picked;
    console.log(`${key}: ${picked.length} candidates`);
  }
  writeFileSync(join(out, 'candidates.json'), JSON.stringify(all, null, 2));
}

if (/[\\/]photos\.ts$/.test(process.argv[1] ?? '')) main().catch(e => { console.error(e); process.exit(1); });
