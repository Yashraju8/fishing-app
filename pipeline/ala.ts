// Atlas of Living Australia (biocache) occurrence search helpers.
export const ALA_BASES = ['https://biocache-ws.ala.org.au/ws', 'https://api.ala.org.au/occurrences'];

// Settled by the Task 1 probe (see ledger): which base works, and how wide to look.
export const ALA_BASE = ALA_BASES[0];
export const RADIUS_KM = 3;
export const SINCE_YEAR = 2000;

export interface SearchParams {
  q?: string; fq: string[]; lat?: number; lon?: number; radiusKm?: number; facets: string; flimit: number;
}

export function alaSearchUrl(base: string, p: SearchParams): string {
  const parts = [`q=${encodeURIComponent(p.q ?? '*:*')}`, ...p.fq.map(f => `fq=${encodeURIComponent(f)}`)];
  if (p.lat !== undefined && p.lon !== undefined) parts.push(`lat=${p.lat}`, `lon=${p.lon}`, `radius=${p.radiusKm ?? RADIUS_KM}`);
  parts.push(`facets=${encodeURIComponent(p.facets)}`, `flimit=${p.flimit}`, 'pageSize=0');
  return `${base}/occurrences/search?${parts.join('&')}`;
}

type FacetJson = { facetResults?: { fieldName: string; fieldResult: { label: string; count: number }[] }[] };

export function parseFacet(json: unknown, field: string): { label: string; count: number }[] {
  const f = (json as FacetJson)?.facetResults?.find(r => r.fieldName === field);
  return f ? f.fieldResult.map(r => ({ label: r.label, count: r.count })) : [];
}
