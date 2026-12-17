// Finds freely licensed photo candidates for every fish and bait on Wikimedia Commons, and for fish on iNaturalist.
// Run on GitHub Actions (the dev sandbox can't reach Commons):
//   probe.yml with script=pipeline/photos.ts → artifact probe-out/photos/<key>-<n>.jpg + candidates.json
// Candidates are then checked by eye and picked with pipeline/pick-photos.ts.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SPECIES } from '../src/species/catalogue';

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

/** iNaturalist licence codes we can use: CC0, CC BY, CC BY-SA. The photo's own code decides, not the observation's. */
export function inatLicenceOk(code: string | null | undefined): boolean {
  return ['cc0', 'cc-by', 'cc-by-sa'].includes((code ?? '').toLowerCase());
}

export function inatLicence(code: string): string {
  const c = code.toLowerCase();
  return c === 'cc0' ? 'CC0' : c.toUpperCase().replace(/^CC-/, 'CC ');
}

/** "(c) Jane Citizen, some rights reserved (CC BY)" → "Jane Citizen". */
export function inatCredit(attribution: string): string {
  const uploaded = /uploaded by (.+)$/i.exec(attribution);
  if (uploaded) return uploaded[1].trim();
  return attribution.replace(/^\(c\)\s*/i, '').replace(/,\s*(some|no|all) rights reserved.*$/i, '').trim().slice(0, 120);
}

/** Command line: subject keys, plus --anywhere to search iNaturalist worldwide instead of Australia only,
 *  --any-shape to keep tall photos too (picked with a turn), and --grid for Phase 6 grid cut-out candidates. */
export function parseArgs(argv: string[]): { subjects: string[]; anywhere: boolean; anyShape: boolean; grid: boolean } {
  return { subjects: argv.filter(a => !a.startsWith('--')), anywhere: argv.includes('--anywhere'), anyShape: argv.includes('--any-shape'), grid: argv.includes('--grid') };
}

/** The guide hero is wide, so tall photos crop badly. Unknown sizes (0) pass to the eye check. */
export const landscape = (width: number, height: number) => !width || !height || width >= height;

/** iNaturalist search results link the square thumbnail; the large size is about 1024 px. */
export const inatLarge = (url: string) => url.replace(/\/square\.(jpe?g|png)/i, '/large.$1');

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
  tflat: ['Platycephalus richardsoni', 'Neoplatycephalus richardsoni'],
  mahi: ['Coryphaena hippurus', 'mahi-mahi fish'],
  bonito: ['Sarda australis', 'Australian bonito'],
  morwong: ['Nemadactylus douglasii', 'grey morwong'],
  bass: ['Macquaria novemaculeata', 'Percalates novemaculeata', 'Australian bass fish'],
  cod: ['Maccullochella peelii', 'Murray cod'],
  gperch: ['Macquaria ambigua', 'golden perch fish'],
  rtrout: ['Oncorhynchus mykiss', 'rainbow trout'],
  btrout: ['Salmo trutta', 'brown trout'],
  carp: ['Cyprinus carpio', 'common carp'],
  redfin: ['Perca fluviatilis', 'European perch'],
};
/** Phase 6 grid: extra Commons terms for fish whose guide photo won't cut out (a hand, a ruler, a second fish, line,
 *  a washed-out colour). Specimen shots (the FDA Regulatory Fish Encyclopedia, RFEIMG, is public domain) and old plates
 *  sit on plain backgrounds and are side-on. */
const GRID: Record<string, string[]> = {
  bscrab: ['Portunus pelagicus RFEIMG', 'Portunus RFEIMG', 'Portunus pelagicus specimen', 'Portunus armatus Australian Museum', 'Portunus pelagicus illustration'],
  bsflat: ['Platycephalus caeruleopunctatus Australian Museum', 'Platycephalus caeruleopunctatus specimen'],
  dflat: ['Platycephalus RFEIMG', 'Platycephalus fuscus Australian Museum', 'Platycephalus fuscus specimen', 'Platycephalus fuscus illustration'],
  drummer: ['Girella elevata Australian Museum', 'Girella elevata specimen'],
  gar: ['Hyporhamphus australis Australian Museum', 'Hyporhamphus melanochir specimen', 'Hyporhamphus illustration'],
  king: ['Seriola lalandi specimen', 'Seriola lalandi illustration', 'Seriola lalandi Australian Museum'],
  ljacket: ['Meuschenia freycineti Australian Museum', 'Meuschenia trachylepis specimen', 'Monacanthidae Australian Museum'],
  snapper: ['Chrysophrys auratus Australian Museum', 'Pagrus auratus specimen', 'Chrysophrys auratus illustration'],
  strev: ['Pseudocaranx dentex RFEIMG', 'Pseudocaranx RFEIMG', 'Pseudocaranx georgianus Australian Museum', 'Pseudocaranx dentex specimen', 'Pseudocaranx illustration'],
  swhiting: ['Sillago ciliata Australian Museum', 'Sillago ciliata specimen', 'Sillago illustration'],
  tflat: ['Neoplatycephalus richardsoni RFEIMG', 'Platycephalidae RFEIMG', 'Platycephalus richardsoni Australian Museum', 'Neoplatycephalus richardsoni specimen', 'Platycephalus richardsoni illustration'],
  yscad: ['Trachurus novaezelandiae Australian Museum', 'Trachurus novaezelandiae specimen', 'Trachurus illustration'],
};

/** Commons terms for a subject: the grid terms first when looking for grid candidates, then the guide terms. */
export function searchTerms(key: string, grid: boolean): string[] {
  const base = FISH[key] ?? BAIT[key] ?? [];
  return grid ? [...(GRID[key] ?? []), ...base] : base;
}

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
  frames: ['salmon frame', 'filleted fish skeleton', 'fish skeleton fillet', 'fish rack bones', 'fish carcass'],
  earthworm: ['earthworms', 'earthworm Lumbricus', 'fishing worms'],
  fwshrimp: ['Paratya australiensis', 'Macrobrachium australiense'],
  fwyabby: ['Cherax destructor', 'yabby crayfish'],
  grub: ['witchetty grub', 'Endoxyla larva', 'Cossidae larva'],
  mudeye: ['dragonfly nymph', 'Anisoptera larva', 'dragonfly larva'],
  corn: ['sweet corn kernels', 'corn kernels'],
};

interface Candidate { n: number; title: string; sourceUrl: string; credit: string; licence: string; width: number; height: number }

const INAT = 'https://api.inaturalist.org/v1/observations';
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** The scientific name from a catalogue ALA query, e.g. taxon_name:"Seriola lalandi" → Seriola lalandi. */
const taxonOf = (key: string) => /"(.+)"/.exec(SPECIES.find(s => s.key === key)?.alaQuery ?? '')?.[1];

/** Where iNaturalist files a subject under another name than the catalogue, or a bait that is one species. */
const INAT_NAME: Record<string, string> = {
  fwshrimp: 'Paratya australiensis',
};

/** The name to search iNaturalist with, or undefined to skip iNaturalist. */
export const inatTaxonFor = (key: string): string | undefined => INAT_NAME[key] ?? (key in FISH ? taxonOf(key) : undefined);

interface InatPhoto { id: number; license_code?: string | null; attribution?: string; url?: string; original_dimensions?: { width?: number; height?: number } }
type InatCandidate = { id: number; url: string; credit: string; licence: string; sourceUrl: string; width: number; height: number };

/** A photo from iNaturalist's curated species photos, or null when its licence doesn't pass. */
export function inatPhotoCandidate(p: InatPhoto): InatCandidate | null {
  if (!inatLicenceOk(p.license_code) || !p.url) return null;
  return {
    id: p.id, url: inatLarge(p.url), credit: inatCredit(p.attribution ?? ''), licence: inatLicence(p.license_code!),
    sourceUrl: `https://www.inaturalist.org/photos/${p.id}`, width: p.original_dimensions?.width ?? 0, height: p.original_dimensions?.height ?? 0,
  };
}

/** The species' curated photos on iNaturalist (what its species page shows), best first. */
async function inatTaxonPhotos(taxon: string): Promise<InatCandidate[]> {
  await sleep(1000);
  const found = await fetch(`https://api.inaturalist.org/v1/taxa?${new URLSearchParams({ q: taxon, per_page: '1' })}`, { headers: { 'User-Agent': UA } });
  if (!found.ok) throw new Error(`iNaturalist taxa search failed ${found.status} for ${taxon}`);
  const top = (await found.json()).results?.[0];
  const id = top?.id;
  console.log(`  iNaturalist taxa search ${taxon}: ${top ? `${top.id} ${top.name}` : 'none'}`);
  if (!id) return [];
  await sleep(1000);
  const res = await fetch(`https://api.inaturalist.org/v1/taxa/${id}`, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`iNaturalist taxon ${id} failed ${res.status}`);
  const photos: { photo: InatPhoto }[] = (await res.json()).results?.[0]?.taxon_photos ?? [];
  console.log(`  iNaturalist taxon ${id} (${taxon}): ${photos.length} curated photos`);
  return photos.map(tp => inatPhotoCandidate(tp.photo)).filter((c): c is InatCandidate => c !== null);
}

/** Research-grade Australian sightings, most-voted first; only photos whose own licence passes. */
async function inatPhotos(taxon: string, anywhere: boolean): Promise<{ url: string; credit: string; licence: string; sourceUrl: string; id: number; width: number; height: number }[]> {
  const q = new URLSearchParams({
    taxon_name: taxon, quality_grade: 'research', photo_license: 'cc0,cc-by,cc-by-sa', photos: 'true',
    per_page: '30', order_by: 'votes',
    ...(anywhere ? {} : { place_id: '6744' }),
  });
  await sleep(1000); // iNaturalist asks for about one request a second
  const res = await fetch(`${INAT}?${q}`, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`iNaturalist search failed ${res.status} for ${taxon}`);
  const json = await res.json();
  console.log(`  iNaturalist sightings for ${taxon}: ${json.total_results ?? 0}`);
  const out = [];
  for (const o of json.results ?? []) {
    for (const p of o.photos ?? []) {
      if (!inatLicenceOk(p.license_code) || !p.url) continue;
      const d = p.original_dimensions ?? {};
      out.push({ url: inatLarge(p.url), credit: inatCredit(p.attribution ?? ''), licence: inatLicence(p.license_code), sourceUrl: o.uri, id: o.id, width: d.width ?? 0, height: d.height ?? 0 });
    }
  }
  return out;
}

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
  const { subjects: only, anywhere, anyShape, grid } = parseArgs(process.argv.slice(2)); // optional: just these subjects
  const shapeOk = (w: number, h: number) => anyShape || landscape(w, h);
  const MAX = grid ? 10 : 6; // grid runs look wider: most photos show hands, rulers or shoals
  for (const key of Object.keys({ ...FISH, ...BAIT })) {
    if (only.length && !only.includes(key)) continue;
    const terms = searchTerms(key, grid);
    const picked: Candidate[] = [];
    const seen = new Set<string>();
    for (const term of terms) {
      if (picked.length >= MAX) break;
      let pages: any[] = [];
      try { pages = await search(term); } catch (e) { console.log(String(e)); continue; }
      for (const p of pages) {
        if (picked.length >= MAX) break;
        const ii = p.imageinfo?.[0];
        if (!ii || seen.has(p.title)) continue;
        seen.add(p.title);
        if (!['image/jpeg', 'image/png'].includes(ii.mime) || ii.width < 500 || !shapeOk(ii.width, ii.height)) continue;
        const { credit, licence } = creditOf(ii.extmetadata ?? {});
        if (!allowedLicence(licence)) continue;
        const img = await fetch(ii.thumburl, { headers: { 'User-Agent': UA } });
        if (!img.ok) continue;
        const n = picked.length + 1;
        writeFileSync(join(out, `${key}-${n}.jpg`), Buffer.from(await img.arrayBuffer()));
        picked.push({ n, title: p.title, sourceUrl: ii.descriptionurl, credit, licence, width: ii.width, height: ii.height });
      }
    }
    const taxon = inatTaxonFor(key);
    if (taxon) {
      let found: InatCandidate[] = [];
      try { found.push(...await inatTaxonPhotos(taxon)); } catch (e) { console.log(String(e)); }
      try { found.push(...await inatPhotos(taxon, anywhere)); } catch (e) { console.log(String(e)); }
      let added = 0;
      for (const f of found) {
        if (added >= MAX) break;
        if ((f.width && f.width < 500) || !shapeOk(f.width, f.height)) continue;
        const img = await fetch(f.url, { headers: { 'User-Agent': UA } });
        if (!img.ok) continue;
        const n = picked.length + 1;
        writeFileSync(join(out, `${key}-${n}.jpg`), Buffer.from(await img.arrayBuffer()));
        picked.push({ n, title: f.sourceUrl.includes('/photos/') ? `iNaturalist photo ${f.id}` : `iNaturalist observation ${f.id}`, sourceUrl: f.sourceUrl, credit: f.credit, licence: f.licence, width: f.width, height: f.height });
        added++;
      }
    }
    all[key] = picked;
    console.log(`${key}: ${picked.length} candidates`);
  }
  writeFileSync(join(out, 'candidates.json'), JSON.stringify(all, null, 2));
}

if (/[\\/]photos\.ts$/.test(process.argv[1] ?? '')) main().catch(e => { console.error(e); process.exit(1); });
