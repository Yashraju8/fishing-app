export interface SpeciesDef {
  key: string;
  name: string;
  /** ALA filter query (biocache fq) that selects this fish. */
  alaQuery: string;
}

/** Every species has a guide card (src/species/cards.ts), in this order. */
const card = (key: string, name: string, alaQuery: string): SpeciesDef => ({ key, name, alaQuery });

export const SPECIES: SpeciesDef[] = [
  card('ybream', 'Yellowfin bream', 'taxon_name:"Acanthopagrus australis"'),
  card('dflat', 'Dusky flathead', 'taxon_name:"Platycephalus fuscus"'),
  card('swhiting', 'Sand whiting', 'taxon_name:"Sillago ciliata"'),
  card('tailor', 'Tailor', 'taxon_name:"Pomatomus saltatrix"'),
  card('luderick', 'Luderick', 'taxon_name:"Girella tricuspidata"'),
  card('strev', 'Silver trevally', 'taxon_name:"Pseudocaranx georgianus"'),
  card('snapper', 'Snapper', 'taxon_name:"Chrysophrys auratus"'),
  card('mulloway', 'Mulloway', 'taxon_name:"Argyrosomus japonicus"'),
  card('tarwhine', 'Tarwhine', 'taxon_name:"Rhabdosargus sarba"'),
  card('ljacket', 'Leatherjackets', 'family:"Monacanthidae"'),
  card('gar', 'Eastern sea garfish', 'taxon_name:"Hyporhamphus australis"'),
  card('mullet', 'Sea mullet', 'taxon_name:"Mugil cephalus"'),
  card('yscad', 'Yellowtail scad', 'taxon_name:"Trachurus novaezelandiae"'),
  card('squid', 'Southern calamari', 'taxon_name:"Sepioteuthis australis"'),
  card('bscrab', 'Blue swimmer crab', 'taxon_name:"Portunus armatus"'),
  card('salmon', 'Australian salmon', 'taxon_name:"Arripis trutta"'),
  card('king', 'Yellowtail kingfish', 'taxon_name:"Seriola lalandi"'),
  card('twhiting', 'Trumpeter whiting', 'taxon_name:"Sillago maculata"'),
  card('bsflat', 'Bluespotted flathead', 'taxon_name:"Platycephalus caeruleopunctatus"'),
  card('flounder', 'Flounder', 'genus:"Pseudorhombus"'),
  card('drummer', 'Rock blackfish', 'taxon_name:"Girella elevata"'),
  // Phase 5: offshore, then freshwater.
  card('tflat', 'Tiger flathead', 'taxon_name:"Platycephalus richardsoni"'),
  card('mahi', 'Mahi mahi', 'taxon_name:"Coryphaena hippurus"'),
  card('bonito', 'Australian bonito', 'taxon_name:"Sarda australis"'),
  card('morwong', 'Grey morwong', 'taxon_name:"Nemadactylus douglasii"'),
  card('bass', 'Australian bass', 'taxon_name:"Macquaria novemaculeata"'),
  card('cod', 'Murray cod', 'taxon_name:"Maccullochella peelii"'),
  card('gperch', 'Golden perch', 'taxon_name:"Macquaria ambigua"'),
  card('rtrout', 'Rainbow trout', 'taxon_name:"Oncorhynchus mykiss"'),
  card('btrout', 'Brown trout', 'taxon_name:"Salmo trutta"'),
  card('carp', 'Carp', 'taxon_name:"Cyprinus carpio"'),
  card('redfin', 'Redfin', 'taxon_name:"Perca fluviatilis"'),
];

export const speciesByKey: Record<string, SpeciesDef> = Object.fromEntries(SPECIES.map(s => [s.key, s]));

/** The scientific name in a fish's ALA query: a species, genus or family. */
export function scientificName(key: string): string | undefined {
  return /(?:taxon_name|genus|family):"([^"]+)"/.exec(speciesByKey[key]?.alaQuery ?? '')?.[1];
}
