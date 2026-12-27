import { definitionOf } from '../simulation/building/objects.ts';
import type { PlacedRide } from '../simulation/building/objects.ts';
import { ALL_PLOTS, parkBounds } from '../simulation/building/plots.ts';
import { LEVEL_HEIGHT, rotateFlat, toPark } from '../simulation/grid.ts';
import type { Wall } from '../simulation/rides/engine.ts';
import { motionFor } from '../simulation/rides/placed.ts';
import type { Vector } from '../simulation/vector.ts';
import type { Park } from './avatar.ts';
import { box } from './colliders.ts';
import type { Collider } from './colliders.ts';

/** The inside of a Ride that the Avatar explores on foot, where it stands in the park. */
export interface InsideRide extends Park {
  readonly colliders: readonly Collider[];
  readonly start: Vector;
  readonly facing: number;
  readonly out: { readonly x: number; readonly z: number; readonly within: number };
  heightAt(x: number, z: number, from?: number, clock?: number): number;
}

const known = new WeakMap<PlacedRide, InsideRide | null>();

export function insideRide(object: PlacedRide): InsideRide | undefined {
  let place = known.get(object);
  if (place === undefined) {
    place = build(object) ?? null;
    known.set(object, place);
  }
  return place ?? undefined;
}

/** Walls inside a Ride as solid shapes, where it stands in the park. */
function wallsInPark(object: PlacedRide, walls: readonly Wall[]): Collider[] {
  const { size } = definitionOf(object);
  const base = object.level * LEVEL_HEIGHT;
  const isTurned = object.rotation % 2 === 1;
  return walls.map(({ x, z, width, depth, bottom, top }) => {
    const wall = toPark(object, size, { x, y: 0, z });
    const [wide, deep] = isTurned ? [depth, width] : [width, depth];
    return box(wall.x, wall.z, wide, deep, top - bottom, base + bottom);
  });
}

/** Walls keep the Avatar in, so the edge of the park does not matter. */
const EVERYWHERE = parkBounds(ALL_PLOTS);
const NO_WALLS: readonly Collider[] = [];
const knownWalls = new WeakMap<PlacedRide, readonly Collider[]>();
/** What a camera that follows a rider must keep in front of. */
export function wallsAround(object: PlacedRide): readonly Collider[] {
  const { walls } = motionFor(object);
  if (walls.length === 0) return NO_WALLS;
  let colliders = knownWalls.get(object);
  if (!colliders) knownWalls.set(object, (colliders = wallsInPark(object, walls)));
  return colliders;
}

function build(object: PlacedRide): InsideRide | undefined {
  const { inside } = motionFor(object);
  if (!inside) return undefined;
  const { size } = definitionOf(object);
  const at = (point: Vector) => toPark(object, size, point);
  const middle = at({ x: 0, y: 0, z: 0 });
  const base = object.level * LEVEL_HEIGHT;
  const forward = rotateFlat(inside.forward.x, inside.forward.z, object.rotation);
  const back = ((4 - object.rotation) % 4) as 0 | 1 | 2 | 3;
  return {
    bounds: EVERYWHERE,
    colliders: wallsInPark(object, inside.walls),
    start: at(inside.start),
    facing: Math.atan2(-forward.x, -forward.z),
    out: { ...at({ ...inside.out, y: 0 }), within: inside.out.within },
    heightAt(x, z, from = base, clock) {
      const own = rotateFlat(x - middle.x, z - middle.z, back);
      return base + inside.heightAt(own.x, own.z, from - base, clock);
    },
  };
}
