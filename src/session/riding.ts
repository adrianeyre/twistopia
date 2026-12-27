import type { PlacedObject, PlacedRide } from '../simulation/building/objects.ts';
import { circuitOf } from '../simulation/coaster/validation.ts';
import { motionFor } from '../simulation/rides/placed.ts';
import type { SeatPose, Trip } from '../simulation/rides/engine.ts';
import { rideSeatPose, runOf, trainSeatPose } from '../simulation/rides/seats.ts';
import type { MotionView } from '../worker/playback.ts';

/** Where a rider is in the frame being drawn. The Worker uses the same motion, so they agree. */
export function seatInView(
  view: MotionView,
  object: PlacedObject,
  seat: number,
  since: number,
): SeatPose | undefined {
  if (object.kind === 'coaster') {
    const track = circuitOf(object);
    const train = track && view.train(object.id, track.length);
    return track && train ? trainSeatPose(object, track, train.distance, seat) : undefined;
  }
  if (object.kind !== 'ride') return undefined;
  const together = motionFor(object).flow === 'together';
  return rideSeatPose(
    object,
    seat,
    together ? view.rideSeconds(object.id) : view.riderSeconds(since),
    {
      ...view.steered(object.id),
      run: runOf(object, view.rideBegan(object.id), since),
      clock: view.rideSeconds(object.id),
    },
  );
}

/** Everybody on a Ride whose riders go one by one, for the parts of it that go with them. */
export function tripsOn(view: MotionView | undefined, object: PlacedRide): Trip[] {
  if (!view || motionFor(object).flow !== 'one-by-one') return [];
  const began = view.rideBegan(object.id);
  const riders = view.snapshot.attractions.find(({ id }) => id === object.id)?.riders ?? [];
  return riders.map(({ since }) => ({
    run: runOf(object, began, since),
    seconds: view.riderSeconds(since),
  }));
}
