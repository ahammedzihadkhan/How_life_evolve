/** Small pure models behind the teaching diagrams, kept apart so they can be tested. */
type Rand = () => number;

/** Survivors refill the population. If everyone was caught, the old mix cannot be rebuilt. */
export function breed(survivors: boolean[], size: number, rand: Rand): boolean[] {
  if (!survivors.length) return Array.from({ length: size }, () => rand() < 0.5);
  return Array.from({ length: size }, () => survivors[Math.floor(rand() * survivors.length)]);
}

/** Share of one variant over time when each of 2N gene copies is drawn at random. */
export function driftRun(animals: number, generations: number, rand: Rand): number[] {
  const copies = animals * 2;
  const out = [0.5];
  for (let g = 0; g < generations; g++) {
    const p = out[g];
    let hits = 0;
    for (let i = 0; i < copies; i++) if (rand() < p) hits++;
    out.push(hits / copies);
  }
  return out;
}

const BASES = 'TCAG';
const AMINO = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
const NAMES: Record<string, string> = {
  A: 'Ala', R: 'Arg', N: 'Asn', D: 'Asp', C: 'Cys', Q: 'Gln', E: 'Glu', G: 'Gly', H: 'His', I: 'Ile',
  L: 'Leu', K: 'Lys', M: 'Met', F: 'Phe', P: 'Pro', S: 'Ser', T: 'Thr', W: 'Trp', Y: 'Tyr', V: 'Val', '*': 'STOP',
};

/** Standard genetic code, built from the usual TCAG table order. */
export const CODONS: Record<string, string> = Object.fromEntries(
  [...AMINO].map((aa, i) => [BASES[i >> 4] + BASES[(i >> 2) & 3] + BASES[i & 3], NAMES[aa]])
);

export function mutateOnce(dna: string, rand: Rand) {
  // The first codon (the start signal) is left alone.
  const at = 3 + Math.floor(rand() * (dna.length - 3));
  const others = [...'ACGT'].filter((b) => b !== dna[at]);
  const next = dna.slice(0, at) + others[Math.floor(rand() * 3)] + dna.slice(at + 1);
  const c = at - (at % 3);
  const before = CODONS[dna.slice(c, c + 3)];
  const after = CODONS[next.slice(c, c + 3)];
  const kind: 'silent' | 'changed' | 'stop' = after === before ? 'silent' : after === 'STOP' ? 'stop' : 'changed';
  return { dna: next, at, kind };
}

/** Day of the year when the whole age of the Earth is squeezed into 365 days. */
export const EARTH_AGE_MA = 4540;
export function calendarDate(agoMa: number): Date {
  return new Date(Date.UTC(2023, 0, 1) + (1 - agoMa / EARTH_AGE_MA) * 365 * 86400000);
}
