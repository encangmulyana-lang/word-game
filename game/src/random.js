// A small seeded random number generator (mulberry32): the same seed always
// deals the same letters, so a screenshot scene is the same frame every run.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from `items` using `rng`, uniformly. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** An integer from 0 (inclusive) to `max` (exclusive) from `rng`. */
export function intBelow(rng, max) {
  return Math.floor(rng() * max);
}
