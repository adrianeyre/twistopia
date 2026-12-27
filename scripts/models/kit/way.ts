import { rideSchema } from '../../../src/simulation/content/schema.ts';
import { motionOf } from '../../../src/simulation/rides/engines.ts';
import { sheet } from './fairground.ts';

/** Reads the way that riders take from a Ride's own definition, so that its model always fits. */

type Point = readonly [number, number, number];
type Flat = readonly [number, number];

/** Everywhere that the first rider goes, in order, and never two places closer than 5 cm. */
function placesOf(definition: unknown, isWanted: (stance: string) => boolean): readonly Point[] {
  const ride = rideSchema.parse(definition);
  const motion = motionOf(ride);
  const points: Point[] = [];
  for (let step = 0; step <= motion.runTime(0) * 60; step++) {
    const { position, stance } = motion.seatPose(0, step / 60);
    if (!isWanted(stance ?? 'sit')) continue;
    const last = points.at(-1);
    const { x, y, z } = position;
    if (!last || Math.hypot(x - last[0], y - last[1], z - last[2]) > 0.05) points.push([x, y, z]);
  }
  return points;
}

/** Everywhere that the first rider slides. */
export const slideOf = (definition: unknown): readonly Point[] =>
  placesOf(definition, (stance) => stance === 'slide');

/** The part of the walk that is nearest to two places, such as the two ends of a bridge. */
export function walkBetween(definition: unknown, from: Point, to: Point): readonly Point[] {
  const walk = placesOf(definition, (stance) => stance === 'walk');
  const nearest = (place: Point): number => {
    const far = walk.map(([x, y, z]) => Math.hypot(x - place[0], y - place[1], z - place[2]));
    return far.indexOf(Math.min(...far));
  };
  return walk.slice(nearest(from), nearest(to) + 1);
}

/** The height of a line of points at any `z`. Beyond either end it stays level. */
export function heightAlong(points: readonly Point[], z: number): number {
  const next = points.findIndex((point) => point[2] >= z);
  if (next === 0) return (points[0] as Point)[1];
  if (next < 0) return (points.at(-1) as Point)[1];
  const [a, b] = [points[next - 1] as Point, points[next] as Point];
  return a[1] + ((b[1] - a[1]) * (z - a[2])) / (b[2] - a[2]);
}

/** An outline drawn as [x, up], carried along a slide. `surface` gives the height at any `z`. */
export const carried = (
  outline: readonly Flat[],
  places: readonly number[],
  surface: (z: number) => number,
  flip = false,
) =>
  sheet(
    outline.length - 1,
    places.length - 1,
    (u, v) => {
      const [x, up] = outline[Math.round(u * (outline.length - 1))] as Flat;
      const z = places[Math.round(v * (places.length - 1))] as number;
      return [x, surface(z) + up, z];
    },
    flip,
  );
