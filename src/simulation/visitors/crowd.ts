import { layoutOf } from '../state.ts';
import type { ParkState } from '../state.ts';
import { laneOf } from './visitor.ts';
import type { Visitor } from './visitor.ts';
import type { Vector } from '../vector.ts';

/** Visitors are kept in the order of their numbers, so one can be found quickly. */
export function visitorOf({ visitors }: ParkState, id: number): Visitor | undefined {
  let [low, high] = [0, visitors.length - 1];
  while (low <= high) {
    const middle = (low + high) >> 1;
    const visitor = visitors[middle] as Visitor;
    if (visitor.id === id) return visitor;
    if (visitor.id < id) low = middle + 1;
    else high = middle - 1;
  }
  return undefined;
}

/** Where one Visitor walks on a path tile. */
export function placeOnTile(state: ParkState, id: number, tile: number): Vector {
  const layout = layoutOf(state);
  const middle = layout.middleOf(tile);
  const lane = laneOf(id);
  const [x, z] = [middle.x + lane.x, middle.z + lane.z];
  return { x, y: layout.heightAt(x, z), z };
}

/** Walks a Visitor to the nearest path, from wherever they are, keeping out of lakes. */
export function sendBackToPath(state: ParkState, id: number): void {
  const visitor = visitorOf(state, id);
  if (!visitor) return;
  const way = layoutOf(state).wayToPath(visitor.x, visitor.z);
  const tile = way?.tile ?? layoutOf(state).nearestPath(visitor.x, visitor.z);
  const place = placeOnTile(state, id, tile);
  if (!way) {
    // Cut off by water, so they are helped across.
    visitor.x = place.x;
    visitor.y = place.y;
    visitor.z = place.z;
  }
  visitor.activity = 'returning';
  if (visitor.goal.kind !== 'home') visitor.goal = { kind: 'wander' };
  visitor.tile = tile;
  visitor.previous = tile;
  visitor.route = [...(way?.points ?? []), place];
}
