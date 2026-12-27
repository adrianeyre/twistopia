import { BLUEPRINTS, RIDES } from '../content/catalogue.ts';
import type { RideDefinition } from '../content/schema.ts';
import type { Buildable } from '../building/objects.ts';
import { isAttraction, trackOf } from '../building/objects.ts';
import { motionFor } from '../rides/placed.ts';
import { layoutOf, findObject } from '../state.ts';
import type { ParkState } from '../state.ts';
import { applyCommand } from '../commands.ts';
import { PARK_EDGE, PARK_TILES, TILE } from '../grid.ts';
import type { Spot } from '../grid.ts';
import { at, build, connect, lineOf, newPark, passTest, run, runUntil, send } from './parks.ts';

export interface Subject {
  readonly name: string;
  readonly item: Buildable;
  readonly spot: Spot;
}

/** The path from the gate that every test joins its Ride on to. */
const layMainPath = (state: ParkState): void =>
  send(state, {
    type: 'layPath',
    kind: 'path',
    level: 0,
    tiles: lineOf([32, 63], [32, 57], [12, 57]),
  });

/** A Coaster spreads out from where it starts, so this finds a start and a turn that fit the park. */
function coasterSpot(item: Buildable): Spot {
  const state = newPark();
  layMainPath(state);
  for (const rotation of [0, 1, 2, 3] as const) {
    for (let z = 2; z < PARK_TILES - 2; z += 2) {
      for (let x = 2; x < PARK_TILES - 2; x += 2) {
        const spot = at(x, z, rotation);
        if (applyCommand(state, { type: 'place', item, spot })) continue;
        const object = findObject(state, state.nextId - 1);
        const south =
          object?.kind === 'coaster'
            ? Math.max(...trackOf(object).frames.map(({ position }) => position.z))
            : Infinity;
        send(state, { type: 'undo' });
        // Leave room for paths between the track and the gate.
        if (south < PARK_EDGE - 6 * TILE) return spot;
      }
    }
  }
  return at(PARK_TILES / 2, PARK_TILES / 2);
}

export const rideSubject = ({ id, name, size }: RideDefinition): Subject => ({
  name,
  item: { kind: 'ride', definition: id },
  // The path is on row 57, so a deep Ride goes further back to leave room for its queue.
  spot: at(24, Math.min(50, 55 - size.depth)),
});

/** Every Ride and Blueprint in the game, found from the catalogue. */
export const subjects = (): Subject[] => [
  ...RIDES.map(rideSubject),
  ...BLUEPRINTS.map(({ id, name }) => {
    const item: Buildable = { kind: 'blueprint', definition: id };
    return { name, item, spot: coasterSpot(item) };
  }),
];

/** Longer than any Ride should take, in seconds. */
const LONGEST_CYCLE = 600;

/**
 * Places a Ride, connects it, opens it, sends Visitors through and has the Avatar ride it.
 * Throws an error that names the Ride and the step that failed.
 */
export function placeAndRide({ name, item, spot }: Subject): void {
  const state = newPark(7);
  const step = <T>(what: string, action: () => T): T => {
    try {
      const result = action();
      if (result === false) throw new Error('it never happened');
      return result;
    } catch (error) {
      throw new Error(
        `${name}: ${what}: ${error instanceof Error ? error.message : String(error)}`,
        {
          cause: error,
        },
      );
    }
  };
  const isWalking = () => state.avatar.status === 'walking';

  layMainPath(state);
  const id = step('place', () => build(state, item, spot));
  if (item.kind === 'blueprint') step('test run', () => passTest(state, id));
  step('connect', () => {
    connect(state, id, 3);
    const warnings = layoutOf(state).attraction(id)?.warnings ?? ['It is not a Ride.'];
    if (warnings.length > 0) throw new Error(warnings.join(' '));
  });
  step('open', () => send(state, { type: 'setOpen', id, open: true }));
  // Somebody has to mend it if it breaks down.
  send(state, { type: 'hire', role: 'mechanic' });
  send(state, { type: 'setParkOpen', open: true });

  const cycles = () => state.attractions[id]?.cycles ?? 0;
  step('carry Visitors', () => runUntil(state, () => cycles() >= 2, LONGEST_CYCLE * 2));
  step('board as the Avatar', () =>
    runUntil(
      state,
      () => {
        if (isWalking()) {
          try {
            send(state, { type: 'joinQueue', id, seat: 'front' });
          } catch {
            // The queue is full, or the Ride has broken down, which sends the whole queue away.
            // Try again on the next step.
          }
        }
        return state.avatar.status === 'riding';
      },
      LONGEST_CYCLE * 2,
    ),
  );
  const object = findObject(state, id);
  if (object?.kind === 'ride' && motionFor(object).inside) {
    // The Avatar walks round by itself for as long as the Player likes, and then leaves.
    run(state, 5);
    step('go to the exit', () => send(state, { type: 'skipRide' }));
  }
  step('finish the Avatar’s ride', () => runUntil(state, isWalking, LONGEST_CYCLE));

  step('let everybody go', () => {
    send(state, { type: 'setOpen', id, open: false });
    if (!runUntil(state, () => state.attractions[id]?.riders.length === 0, LONGEST_CYCLE)) {
      throw new Error('riders are trapped');
    }
    send(state, { type: 'setParkOpen', open: false });
    if (!runUntil(state, () => state.visitors.length === 0, LONGEST_CYCLE)) {
      throw new Error(`${state.visitors.length} Visitors never got home`);
    }
  });
  step('delete', () => {
    send(state, { type: 'delete', id });
    run(state, 1);
    if (state.objects.some(isAttraction)) throw new Error('it is still there');
  });
}
