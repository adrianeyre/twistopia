import { doorwaysOf, isAttraction } from '../building/objects.ts';
import type { Attraction, Buildable } from '../building/objects.ts';
import { Occupancy } from '../building/occupancy.ts';
import { checkPathTile } from '../building/placement.ts';
import { applyCommand } from '../commands.ts';
import type { Command } from '../commands.ts';
import { DIRECTIONS, GATE, beside, isInPark, tileKey, tileOf } from '../grid.ts';
import type { Spot, Tile } from '../grid.ts';
import { createPark, findObject } from '../state.ts';
import type { ParkState } from '../state.ts';
import { stepSimulation } from '../step.ts';

/** Helpers that build and run parks in tests. The game itself does not use them. */

export const newPark = (seed = 42, unlimitedMoney = true): ParkState =>
  createPark({ mode: 'sandbox', seed, name: 'Test park', unlimitedMoney });

export const newCareer = (seed = 42): ParkState =>
  createPark({ mode: 'career', seed, name: 'Test career', unlimitedMoney: false });

/** Sends a command that must work. */
export function send(state: ParkState, command: Command): void {
  const refusal = applyCommand(state, command);
  if (refusal) throw new Error(`${command.type} was refused: ${refusal}`);
}

export function run(state: ParkState, seconds: number): void {
  for (let step = 0; step < Math.round(seconds * 60); step++) stepSimulation(state);
}

/** Runs until something is true. Returns false if it never happens. */
export function runUntil(state: ParkState, isDone: () => boolean, longestSeconds: number): boolean {
  for (let step = 0; step < longestSeconds * 60; step++) {
    if (isDone()) return true;
    stepSimulation(state);
  }
  return isDone();
}

export const at = (x: number, z: number, rotation: Spot['rotation'] = 0, level = 0): Spot => ({
  x,
  z,
  level,
  rotation,
});

export function build(state: ParkState, item: Buildable, spot: Spot): number {
  send(state, { type: 'place', item, spot });
  return state.nextId - 1;
}

/** Lists the tiles of straight lines between corners. */
export function lineOf(...corners: readonly (readonly [number, number])[]): number[] {
  const keys: number[] = [];
  corners.forEach(([x, z], index) => {
    const before = corners[index - 1] ?? [x, z];
    const steps = Math.max(Math.abs(x - before[0]), Math.abs(z - before[1]));
    for (let step = index === 0 ? 0 : 1; step <= steps; step++) {
      const share = steps === 0 ? 0 : step / steps;
      keys.push(
        tileKey({
          x: Math.round(before[0] + (x - before[0]) * share),
          z: Math.round(before[1] + (z - before[1]) * share),
        }),
      );
    }
  });
  return keys;
}

/** Finds the shortest clear way over the ground from one tile to any that passes a test. */
function findWay(
  state: ParkState,
  from: Tile,
  isGoal: (key: number) => boolean,
  avoid: ReadonlySet<number>,
): number[] | undefined {
  const occupancy = new Occupancy(state);
  const start = tileKey(from);
  const cameFrom = new Map<number, number | undefined>([[start, undefined]]);
  for (const key of cameFrom.keys()) {
    if (isGoal(key)) {
      const way: number[] = [];
      for (let step: number | undefined = key; step !== undefined; step = cameFrom.get(step)) {
        way.unshift(step);
      }
      return way;
    }
    DIRECTIONS.forEach((_, direction) => {
      const tile = beside(tileOf(key), direction);
      const next = tileKey(tile);
      if (!isInPark(tile) || cameFrom.has(next) || avoid.has(next)) return;
      if (state.paths[next]?.kind === 'queue' || checkPathTile(tile, 0, occupancy)) return;
      cameFrom.set(next, key);
    });
  }
  return undefined;
}

const isPath = (state: ParkState) => (key: number) => state.paths[key]?.kind === 'path';

/** Joins an attraction to the paths, with a queue line, the way a Player would. */
export function connect(state: ParkState, id: number, queueTiles = 4): void {
  const object = findObject(state, id);
  if (!object || !isAttraction(object)) throw new Error('There is nothing to connect');
  const doorways = doorwaysOf(object);
  if (!doorways) throw new Error('It has no entrance');
  const exitKey = tileKey(doorways.exit.tile);
  const entranceKey = tileKey(doorways.entrance.tile);

  const wayOut = findWay(state, doorways.exit.tile, isPath(state), new Set([entranceKey]));
  if (!wayOut) throw new Error('There is no way from the exit to a path');
  send(state, { type: 'layPath', kind: 'path', level: 0, tiles: wayOut });

  const wayIn = findWay(state, doorways.entrance.tile, isPath(state), new Set([exitKey]));
  if (!wayIn) throw new Error('There is no way from the entrance to a path');
  const line = wayIn.slice(0, -1);
  const queue = line.slice(0, queueTiles);
  const rest = line.slice(queueTiles);
  if (rest.length > 0) send(state, { type: 'layPath', kind: 'path', level: 0, tiles: rest });
  if (queue.length > 0) send(state, { type: 'layPath', kind: 'queue', level: 0, tiles: queue });
}

/** Runs a Coaster's test and waits for the result. */
export function passTest(state: ParkState, id: number): void {
  send(state, { type: 'testCoaster', id });
  const isDone = () => {
    const object = findObject(state, id);
    return object?.kind === 'coaster' && object.test !== null;
  };
  runUntil(state, isDone, 400);
  const object = findObject(state, id);
  if (object?.kind !== 'coaster' || !object.test?.passed) {
    const problems = object?.kind === 'coaster' ? object.test?.problems : undefined;
    throw new Error(`The test run failed: ${JSON.stringify(problems)}`);
  }
}

export function attractionOf(state: ParkState, id: number): Attraction {
  const object = findObject(state, id);
  if (!object || !isAttraction(object)) throw new Error('That is not a Ride');
  return object;
}

/** The gate, and a wide path running across the park from it. */
export const MAIN_PATH = lineOf([GATE.x, GATE.z], [GATE.x, 46], [6, 46], [54, 46]);

/** A busy park with every kind of Ride and all three Stalls, open for business. */
export function busyPark(seed = 42): ParkState {
  const state = newPark(seed);
  send(state, { type: 'layPath', kind: 'path', level: 0, tiles: MAIN_PATH });
  const rides = [
    build(state, { kind: 'ride', definition: 'gallopers' }, at(8, 36)),
    build(state, { kind: 'ride', definition: 'pirate-galleon' }, at(15, 37)),
    build(state, { kind: 'ride', definition: 'helter-skelter' }, at(24, 37)),
  ];
  for (const [index, definition] of ['ice-cream-stall', 'burger-stall', 'drinks-stall'].entries()) {
    build(state, { kind: 'stall', definition }, at(36 + index * 3, 45));
  }
  for (const id of rides) {
    connect(state, id);
    send(state, { type: 'setOpen', id, open: true });
  }
  send(state, { type: 'setParkOpen', open: true });
  return state;
}
