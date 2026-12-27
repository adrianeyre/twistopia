import type { PlacedRide } from '../building/objects.ts';
import { rideDefinition } from '../content/catalogue.ts';
import type { RideDefinition } from '../content/schema.ts';
import type { Tile } from '../grid.ts';
import { motionOf } from './engines.ts';
import type { Motion } from './engines.ts';

type OnRoute = Pick<PlacedRide, 'definition' | 'course'>;

const own = new WeakMap<readonly Tile[], { usual: RideDefinition; changed: RideDefinition }>();

/** A Ride's definition, with the route that the Player gave it in place of the usual one. */
export function definitionFor({ definition: id, course }: OnRoute): RideDefinition {
  const usual = rideDefinition(id);
  if (!course || usual.engine !== 'transport') return usual;
  const known = own.get(course);
  if (known?.usual === usual) return known.changed;
  const changed = { ...usual, motion: { ...usual.motion, course: [...course] } };
  own.set(course, { usual, changed });
  return changed;
}

/** How a Ride that has been built moves. */
export const motionFor = (object: OnRoute): Motion => motionOf(definitionFor(object));
