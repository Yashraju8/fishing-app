// One-off check, run on the Probe workflow: does each catalogue ALA query find records since SINCE_YEAR?
// Usage: npx tsx pipeline/probe-taxa.ts [key ...]   (no keys = every species). Also tries alternative names.
import { mkdirSync, writeFileSync } from 'node:fs';
import { SPECIES } from '../src/species/catalogue';
import { ALA_BASE, alaSearchUrl, SINCE_YEAR } from './ala';

const ALTERNATIVES: Record<string, string[]> = {
  bass: ['taxon_name:"Percalates novemaculeata"'],
  tflat: ['taxon_name:"Neoplatycephalus richardsoni"'],
};

async function count(fq: string): Promise<string> {
  try {
    const res = await fetch(alaSearchUrl(ALA_BASE, { fq: [fq, `year:[${SINCE_YEAR} TO *]`], facets: 'month', flimit: 0 }));
    if (!res.ok) return `HTTP ${res.status}`;
    return String((await res.json() as { totalRecords?: number }).totalRecords ?? '?');
  } catch (e) {
    return String(e);
  }
}

const only = process.argv.slice(2);
const lines: string[] = [];
for (const s of SPECIES.filter(s => !only.length || only.includes(s.key))) {
  lines.push(`${s.key}\t${s.alaQuery}\t${await count(s.alaQuery)}`);
  for (const alt of ALTERNATIVES[s.key] ?? []) lines.push(`${s.key} (alt)\t${alt}\t${await count(alt)}`);
}
console.log(lines.join('\n'));
mkdirSync('probe-out', { recursive: true });
writeFileSync('probe-out/taxa.tsv', lines.join('\n') + '\n');
