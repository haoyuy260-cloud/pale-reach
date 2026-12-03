// Pale Reach — a small seeded random source (mulberry32) plus the name pools.
// One seed makes one star system, so a screenshot scene or a shared seed always
// deals the same worlds in the same order.

export class Rng {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Float in [min, max). */
  range(min, max) {
    return min + this.next() * (max - min);
  }

  /** Integer in [min, max], both ends included. */
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  chance(probability) {
    return this.next() < probability;
  }

  /** A shuffled copy of the list. */
  shuffled(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
}

// Planet names are dealt from these pools so no two worlds in a system share one.
export const PLANET_NAMES = [
  'Vesper', 'Ondine', 'Karras', 'Miren', 'Sova', 'Alder', 'Thren', 'Vael',
  'Cinder', 'Lume', 'Osric', 'Thale', 'Nyra', 'Corvane', 'Selune', 'Arbor',
];

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

// Star names for the chart's header.
export const STAR_NAMES = ['Vesper', 'Aurel', 'Kestrel', 'Thale', 'Mirans', 'Ostra'];
