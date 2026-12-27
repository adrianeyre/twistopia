import { add, dot, length, scale, subtract } from '../vector.ts';
import type { Vector } from '../vector.ts';

/** Helpers that prove two moving things never touch. */

export type Line = readonly [Vector, Vector];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** The shortest distance between two straight lines that both have ends. */
export function gapBetween([a, b]: Line, [c, d]: Line): number {
  const [ab, cd, ca] = [subtract(b, a), subtract(d, c), subtract(a, c)];
  const [aa, cc, ac] = [dot(ab, ab), dot(cd, cd), dot(ab, cd)];
  const [p, q] = [dot(ab, ca), dot(cd, ca)];
  const spread = aa * cc - ac * ac;
  let s = spread > 1e-9 ? clamp((ac * q - cc * p) / spread) : 0;
  const t = cc > 1e-9 ? clamp((ac * s + q) / cc) : 0;
  // The nearest place on the first line may have moved, now that the second one's is known.
  s = aa > 1e-9 ? clamp((ac * t - p) / aa) : 0;
  return length(subtract(add(a, scale(ab, s)), add(c, scale(cd, t))));
}

export const flat = ({ x, z }: Vector): Vector => ({ x, y: 0, z });
