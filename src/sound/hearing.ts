import type { Vector } from '../simulation/vector.ts';

/** Where the Player listens from, and which way is to their right. */
export interface Ears {
  readonly position: Vector;
  readonly right: Vector;
}

/** One sound that goes on for as long as it is wanted. */
export interface Voice {
  /** Tells two sounds of the same kind apart, such as two Rides. */
  readonly key: string;
  readonly sound: string;
  /** From 0 to 1. */
  readonly strength: number;
  /** From -1 on the left to 1 on the right. */
  readonly side: number;
  /** 1 plays at the usual pitch. */
  readonly rate: number;
}

/** A sound is at half its strength this far away, in metres. */
const HALF_AT = 14;
/** Nothing is heard from further away than this. */
export const FURTHEST = 150;
/** Quieter sounds than this are left out. */
const QUIETEST = 0.012;
/** More sounds than this at once would only be a noise, and would keep the computer busy. */
export const MOST_VOICES = 12;

/** How loud something is from this far away, from 1 beside it to 0 out of earshot. */
export function loudnessAt(metres: number): number {
  if (metres >= FURTHEST) return 0;
  const near = 1 / (1 + (metres / HALF_AT) ** 2) ** 0.75;
  // It reaches nothing exactly at the edge, so that it never stops with a click.
  return near * (1 - metres / FURTHEST);
}

/** Works out how one thing in the park sounds from where the Player is. */
export function hear(
  { position, right }: Ears,
  at: Vector,
  voice: Pick<Voice, 'key' | 'sound' | 'strength'> & { readonly rate?: number },
): Voice {
  const [x, y, z] = [at.x - position.x, at.y - position.y, at.z - position.z];
  const metres = Math.hypot(x, y, z);
  // Close by it comes from everywhere, or it would jump from ear to ear.
  const side = (x * right.x + y * right.y + z * right.z) / Math.max(metres, 6);
  return {
    key: voice.key,
    sound: voice.sound,
    strength: voice.strength * loudnessAt(metres),
    side: Math.max(-1, Math.min(1, side)) * 0.8,
    rate: voice.rate ?? 1,
  };
}

/** Keeps the loudest, and leaves out whatever nobody would hear. */
export const audible = (voices: readonly Voice[]): Voice[] =>
  voices
    .filter(({ strength }) => strength >= QUIETEST)
    .sort((a, b) => b.strength - a.strength)
    .slice(0, MOST_VOICES);
