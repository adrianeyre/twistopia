import type { PlacedObject, PlacedRide } from '../building/objects.ts';
import type { DefinitionFor } from '../content/schema.ts';
import type { TrackFrame } from '../coaster/track.ts';
import { TILE, rotateFlat, tileAt, tileKey, toPark } from '../grid.ts';
import type { Vector } from '../vector.ts';
import { definitionFor } from './placed.ts';
import { isGroundKind } from './track-kinds.ts';
import { routeOf, trackFrame } from './transport.ts';
import type { Route } from './transport.ts';

export type Transport = DefinitionFor<'transport'>;

/**
 * The track that a Ride has laid across the park, outside its own tiles. It follows from the
 * Ride's route, so it is never saved.
 */
export interface Way {
  readonly definition: Transport;
  readonly route: Route;
  /** Points on the top of the track, the same distance apart. The last one joins the first. */
  readonly frames: readonly TrackFrame[];
  /** Metres between two points. */
  readonly spacing: number;
  /** True for the points that are in the station. */
  isInStation(index: number): boolean;
}

/** Metres between the points of a way, more or less. */
const SPACING = 0.5;

/** Works out a way without a park round it, as measured from the middle of the Ride. */
export function layWay(definition: Transport): Way {
  const route = routeOf(definition);
  const { length } = route.circuit;
  const count = Math.ceil(length / SPACING);
  const spacing = length / count;
  const frames = Array.from({ length: count }, (_, index): TrackFrame => {
    const { at, x, y, z } = trackFrame(route, index * spacing);
    return {
      position: at,
      forward: { x: -z.x, y: -z.y, z: -z.z },
      up: y,
      right: x,
      curvature: { x: 0, y: 0, z: 0 },
    };
  });
  const platform = (definition.size.width * TILE) / 2;
  return {
    definition,
    route,
    frames,
    spacing,
    isInStation: (index) => Math.min(index, count - index) * spacing < platform - 0.01,
  };
}

const known = new WeakMap<PlacedObject, Way | null>();

/** The track of a Ride in the park, or undefined if it has none. */
export function wayOf(object: PlacedObject): Way | undefined {
  if (object.kind !== 'ride') return undefined;
  let way = known.get(object);
  if (way === undefined) {
    const definition = definitionFor(object);
    way = definition.engine === 'transport' ? putInPark(layWay(definition), object) : null;
    known.set(object, way);
  }
  return way ?? undefined;
}

function putInPark(way: Way, ride: PlacedRide): Way {
  const turn = (vector: Vector): Vector => ({
    ...rotateFlat(vector.x, vector.z, ride.rotation),
    y: vector.y,
  });
  return {
    ...way,
    frames: way.frames.map((frame) => ({
      ...frame,
      position: toPark(ride, way.definition.size, frame.position),
      forward: turn(frame.forward),
      up: turn(frame.up),
      right: turn(frame.right),
    })),
  };
}

/** True for a railway, a road or a canal, which people and paths cannot cross. */
export const isOnGround = ({ definition }: Way): boolean =>
  isGroundKind(definition.motion.track.kind);

/** Every tile that a train passes over outside the station, and the highest and lowest points. */
export function wayTiles(way: Way): Map<number, { low: number; high: number }> {
  const { above, below, halfWidth } = way.definition.motion.track;
  const tiles = new Map<number, { low: number; high: number }>();
  way.frames.forEach(({ position: { x, y, z }, right }, index) => {
    if (way.isInStation(index)) return;
    for (const side of [-halfWidth, 0, halfWidth]) {
      const key = tileKey(tileAt(x + right.x * side, z + right.z * side));
      const before = tiles.get(key);
      tiles.set(key, {
        low: Math.min(before?.low ?? Infinity, y - below),
        high: Math.max(before?.high ?? -Infinity, y + above),
      });
    }
  });
  return tiles;
}
