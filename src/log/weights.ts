// Length–weight figures (W = a × L^b, L = total length in cm, W in grams) from each species' FishBase
// summary page, "Bayesian length-weight" (Ref. 93245), checked 2 Dec 2026. Sources: docs/content/phase-4-weights.md.
// Squid and blue swimmer crab aren't fish, so FishBase has no figure for them.
export interface LengthWeight { a: number; b: number; source: string }

const fb = (name: string) => `https://www.fishbase.se/summary/${name}.html`;

export const LENGTH_WEIGHT: Record<string, LengthWeight> = {
  ybream: { a: 0.01259, b: 3.03, source: fb('Acanthopagrus-australis') },
  dflat: { a: 0.00457, b: 3.09, source: fb('Platycephalus-fuscus') },
  swhiting: { a: 0.00603, b: 3.14, source: fb('Sillago-ciliata') },
  tailor: { a: 0.01072, b: 2.97, source: fb('Pomatomus-saltatrix') },
  luderick: { a: 0.01047, b: 3.03, source: fb('Girella-tricuspidata') },
  strev: { a: 0.0138, b: 2.96, source: fb('Pseudocaranx-georgianus') },
  snapper: { a: 0.02188, b: 2.98, source: fb('Pagrus-auratus') },
  mulloway: { a: 0.01, b: 3.06, source: fb('Argyrosomus-japonicus') },
  tarwhine: { a: 0.01905, b: 2.96, source: fb('Rhabdosargus-sarba') },
  ljacket: { a: 0.0195, b: 2.93, source: fb('Meuschenia-trachylepis') },
  gar: { a: 0.00257, b: 3.09, source: fb('Hyporhamphus-australis') },
  mullet: { a: 0.01202, b: 2.94, source: fb('Mugil-cephalus') },
  yscad: { a: 0.01778, b: 2.99, source: fb('Trachurus-novaezelandiae') },
  salmon: { a: 0.00955, b: 3.01, source: fb('Arripis-trutta') },
  king: { a: 0.01862, b: 2.93, source: fb('Seriola-lalandi') },
  twhiting: { a: 0.00631, b: 3.1, source: fb('Sillago-maculata') },
  bsflat: { a: 0.00457, b: 3.09, source: fb('Platycephalus-caeruleopunctatus') },
  flounder: { a: 0.00589, b: 3.16, source: fb('Pseudorhombus-arsius') },
  drummer: { a: 0.01479, b: 3.08, source: fb('Girella-elevata') },
  // Phase 5, checked 2 Dec 2026 (docs/content/phase-5-weights.md).
  tflat: { a: 0.00457, b: 3.09, source: fb('Platycephalus-richardsoni') },
  mahi: { a: 0.01175, b: 2.88, source: fb('Coryphaena-hippurus') },
  bonito: { a: 0.00933, b: 3.06, source: fb('Sarda-australis') },
  morwong: { a: 0.01175, b: 3.04, source: fb('Nemadactylus-douglasii') },
  bass: { a: 0.01122, b: 3.05, source: fb('Macquaria-novemaculeata') },
  cod: { a: 0.01047, b: 3.01, source: fb('Maccullochella-peelii') },
  gperch: { a: 0.01778, b: 3.06, source: fb('Macquaria-ambigua') },
  rtrout: { a: 0.00933, b: 3.03, source: fb('Oncorhynchus-mykiss') },
  btrout: { a: 0.00871, b: 3.03, source: fb('Salmo-trutta') },
  carp: { a: 0.01778, b: 2.95, source: fb('Cyprinus-carpio') },
  redfin: { a: 0.00912, b: 3.11, source: fb('Perca-fluviatilis') },
};

/** "≈ 680 g" under 1 kg (to 10 g), "≈ 1.4 kg" from 1 kg (to 0.1 kg). */
export function weightFrom(f: LengthWeight, lengthCm: number): string {
  const g = f.a * lengthCm ** f.b;
  // No-break spaces keep "≈ 6.9 kg" on one line.
  return g < 1000 ? `≈\u00a0${Math.round(g / 10) * 10}\u00a0g` : `≈\u00a0${(g / 1000).toFixed(1)}\u00a0kg`;
}

/** An estimated weight for a measured fish, or null when there's no published figure or no length. */
export function weightText(species: string, lengthCm: number | null): string | null {
  const f = LENGTH_WEIGHT[species];
  return f && lengthCm != null && lengthCm > 0 ? weightFrom(f, lengthCm) : null;
}
