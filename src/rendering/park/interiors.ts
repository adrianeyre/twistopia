import { definitionOf } from '../../simulation/building/objects.ts';
import type { PlacedCoaster, PlacedObject } from '../../simulation/building/objects.ts';
import { rideDefinition } from '../../simulation/content/catalogue.ts';
import type { RideDefinition } from '../../simulation/content/schema.ts';
import { DEEPEST_TRACK } from '../../simulation/coaster/pieces.ts';
import { shedOf } from '../../simulation/coaster/shed.ts';
import { TILE, tileAt, tileKey, tileMiddle, tileOf, toPark } from '../../simulation/grid.ts';
import { shedLookOf } from '../track/shed-view.ts';
import type { Vector } from '../../simulation/vector.ts';

/** Parts whose names begin like this are drawn only for somebody who is inside the building. */
export const INSIDE_PART = 'inside';

export interface Interior {
  readonly id: number;
  readonly from: Vector;
  readonly to: Vector;
  readonly brightness: number;
  /** For a building that is not a plain box: the height of the ceiling over each of its tiles. */
  readonly tops?: ReadonlyMap<number, number>;
}

const known = new WeakMap<PlacedObject, Interior | null>();

/** The room inside a building, in the park, or null for anything that people cannot go into. */
export function interiorOf(object: PlacedObject): Interior | null {
  let interior = known.get(object);
  if (interior === undefined && object.kind === 'coaster') {
    interior = shedInterior(object);
    known.set(object, interior);
  }
  if (interior === undefined) {
    const inside = object.kind === 'ride' ? rideDefinition(object.definition).interior : undefined;
    interior = null;
    if (inside && object.kind === 'ride') {
      const corner = ([x, y, z]: readonly [number, number, number]) =>
        toPark(object, definitionOf(object).size, { x, y, z });
      const [a, b] = [corner(inside.from), corner(inside.to)];
      interior = {
        id: object.id,
        from: { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), z: Math.min(a.z, b.z) },
        to: { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y), z: Math.max(a.z, b.z) },
        brightness: inside.brightness,
      };
    }
    known.set(object, interior);
  }
  return interior;
}

/** The inside of the building over an indoor Coaster. */
function shedInterior(coaster: PlacedCoaster): Interior | null {
  const shed = shedOf(coaster);
  if (!shed) return null;
  const middles = [...shed.tiles].map((key) => tileMiddle(tileOf(key)));
  const [xs, zs] = [middles.map(({ x }) => x), middles.map(({ z }) => z)];
  return {
    id: coaster.id,
    from: { x: Math.min(...xs) - TILE / 2, y: DEEPEST_TRACK, z: Math.min(...zs) - TILE / 2 },
    to: { x: Math.max(...xs) + TILE / 2, y: shed.top, z: Math.max(...zs) + TILE / 2 },
    brightness: shedLookOf(coaster).brightness,
    tops: shed.tops,
  };
}

export const isWithin = ({ from, to, tops }: Interior, { x, y, z }: Vector): boolean =>
  x >= from.x &&
  x <= to.x &&
  y >= from.y &&
  y <= to.y &&
  z >= from.z &&
  z <= to.z &&
  (!tops || y <= (tops.get(tileKey(tileAt(x, z))) ?? -Infinity));

/** The building that a point is inside, if it is inside one. */
export function interiorAt(objects: readonly PlacedObject[], point: Vector): Interior | undefined {
  for (const object of objects) {
    const interior = interiorOf(object);
    if (interior && isWithin(interior, point)) return interior;
  }
  return undefined;
}

/** The same test for a model on its own, in the viewer. */
export const isInsideModel = ({ interior }: RideDefinition, { x, y, z }: Vector): boolean =>
  interior !== undefined &&
  isWithin(
    {
      id: 0,
      from: { x: interior.from[0], y: interior.from[1], z: interior.from[2] },
      to: { x: interior.to[0], y: interior.to[1], z: interior.to[2] },
      brightness: 0,
    },
    { x, y, z },
  );
