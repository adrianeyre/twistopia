import { dot } from '../vector.ts';
import type { CoasterStyle } from './styles.ts';
import { wrapDistance } from './track.ts';
import type { Track } from './track.ts';

/**
 * How far each car of a spinning Coaster has turned. It follows from the shape of the track alone,
 * so it needs no place in a save, and the page and the Worker always agree on it. A real car is
 * set turning by the corners, which is what this copies.
 */

/** Full turns that the last stretch adds, so that even a plain oval is a dizzy one. */
const EXTRA_TURNS = 2;
/** Metres after the station before a car begins to turn, and before it by which it has stopped. */
const [STARTS, STOPS] = [6, 8];

const known = new WeakMap<Track, readonly number[]>();

/** Radians turned at each frame. Cars always come back to the station facing forwards. */
function turnsOf(track: Track, spin: number): readonly number[] {
  let turns = known.get(track);
  if (turns) return turns;
  const { frames, length, station } = track;
  const step = length / frames.length;
  const [from, to] = [Math.max(0, station.to) + STARTS, length - STOPS];
  let turned = 0;
  const corners = frames.map(({ curvature, right }, index) => {
    const distance = index * step;
    if (distance > from && distance < to) turned -= dot(curvature, right) * step * spin;
    return turned;
  });
  const whole = Math.PI * 2;
  const wanted = (Math.round(Math.abs(turned) / whole) + EXTRA_TURNS) * whole;
  const extra = (turned < 0 ? -wanted : wanted) - turned;
  turns = corners.map((value, index) => {
    const share = Math.min(1, Math.max(0, (index * step - from) / (to - from)));
    // Gently in and out, so that no car starts or stops with a jerk.
    return value + extra * share * share * (3 - 2 * share);
  });
  known.set(track, turns);
  return turns;
}

/** How far one car has turned to its left, in radians. Every other car turns the other way. */
export function spinAt(
  { spin }: Pick<CoasterStyle, 'spin'>,
  track: Track,
  distance: number,
  car: number,
): number {
  if (spin === undefined) return 0;
  const turns = turnsOf(track, spin);
  const place = (wrapDistance(track, distance) / track.length) * turns.length;
  const index = Math.floor(place) % turns.length;
  const from = turns[index] ?? 0;
  // The last frame leads back to the first, which is a whole number of turns behind it.
  const to = index === turns.length - 1 ? from : (turns[index + 1] ?? from);
  return (car % 2 === 0 ? 1 : -1) * (from + (to - from) * (place - Math.floor(place)));
}
