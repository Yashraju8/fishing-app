import { ALA_BASES, alaSearchUrl, parseFacet } from './ala';

it('builds a radius search with repeated fq', () => {
  const u = alaSearchUrl(ALA_BASES[0], { fq: ['taxon_name:"Acanthopagrus australis"', 'year:[2000 TO *]'], lat: -34.07, lon: 151.13, radiusKm: 3, facets: 'month', flimit: 12 });
  expect(u).toBe('https://biocache-ws.ala.org.au/ws/occurrences/search?q=*%3A*&fq=taxon_name%3A%22Acanthopagrus%20australis%22&fq=year%3A%5B2000%20TO%20*%5D&lat=-34.07&lon=151.13&radius=3&facets=month&flimit=12&pageSize=0');
});
it('reads facet counts from a biocache response', () => {
  const json = { totalRecords: 9, facetResults: [{ fieldName: 'month', fieldResult: [{ label: '1', count: 4 }, { label: '12', count: 5 }] }] };
  expect(parseFacet(json, 'month')).toEqual([{ label: '1', count: 4 }, { label: '12', count: 5 }]);
});
it('returns [] when the facet is missing', () => expect(parseFacet({ facetResults: [] }, 'month')).toEqual([]));
