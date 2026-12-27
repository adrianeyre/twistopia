/**
 * Seeded random numbers, and the simulation's only source of randomness (ADR 0003).
 * The whole state is one unsigned 32-bit integer, so it can be stored with the park.
 */
export type RandomState = number;

export function createRandom(seed: number): RandomState {
  return seed >>> 0;
}

/** Returns a number from 0 up to, but not including, 1, and the state to use next time. */
export function nextRandom(state: RandomState): { value: number; state: RandomState } {
  // The "mulberry32" generator.
  const next = (state + 0x6d2b79f5) >>> 0;
  let mixed = Math.imul(next ^ (next >>> 15), next | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
  return { value: ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296, state: next };
}
