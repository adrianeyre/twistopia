import { describe, expect, it } from 'vitest';
import { RIDES } from '../simulation/content/catalogue.ts';
import type { DefinitionFor } from '../simulation/content/schema.ts';
import type { Inside } from '../simulation/rides/engine.ts';
import { motionOf } from '../simulation/rides/engines.ts';
import { walk } from './avatar.ts';
import type { GroundPosition } from './avatar.ts';
import { box } from './colliders.ts';

type WalkThrough = DefinitionFor<'walk-through'>;
const WALK_THROUGHS = RIDES.filter((ride): ride is WalkThrough => ride.engine === 'walk-through');

/** Walks an Avatar through the building, as a Player with a map would. */
function strollThrough(ride: WalkThrough, startClock: number): GroundPosition | string {
  const { places, links, end, start } = ride.motion;
  const inside = motionOf(ride).inside as Inside;
  const next = new Map<string, string>();
  for (const reached = [end]; reached.length > 0;) {
    const to = reached.shift() as string;
    for (const { from, to: other, slide } of links) {
      for (const [a, b] of slide
        ? [[from, other]]
        : [
            [from, other],
            [other, from],
          ]) {
        if (b !== to || a === end || next.has(a as string)) continue;
        next.set(a as string, to);
        reached.push(a as string);
      }
    }
  }
  let clock = startClock;
  const park = {
    bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 },
    colliders: inside.walls.map(({ x, z, width, depth, bottom, top }) =>
      box(x, z, width, depth, top - bottom, bottom),
    ),
    heightAt: (x: number, z: number, from = 0) => inside.heightAt(x, z, from, clock),
  };
  let at: GroundPosition = inside.start;
  // They begin at the place on the map that is nearest to where the Avatar comes in.
  const flat = (name: string) => {
    const [x, , z] = places[name] as [number, number, number];
    return { x, z, away: Math.hypot(x - at.x, z - at.z) };
  };
  let goal = Object.keys(places)
    .filter((name) => name !== start && (places[name]?.[1] ?? 0) < 0.5 && flat(name).z < 4)
    .reduce((a, b) => (flat(a).away < flat(b).away ? a : b));
  for (let frame = 0; frame < 60 * 180; frame++) {
    clock += 1 / 60;
    if (Math.hypot(at.x - inside.out.x, at.z - inside.out.z) < inside.out.within) return at;
    const { x, z, away } = flat(goal);
    if (away < 0.15) goal = next.get(goal) ?? goal;
    const yaw = Math.atan2(at.x - x, at.z - z);
    at = walk(at, { forward: 1, right: 0 }, yaw, 1 / 60, park);
  }
  return `stuck on the way to ${goal} at ${at.x.toFixed(2)}, ${at.y?.toFixed(2)}, ${at.z.toFixed(2)}`;
}

describe.each(WALK_THROUGHS.map((ride) => [ride.name, ride] as const))('%s', (_, ride) => {
  it.each([0, 1.3, 7.7])('can be walked by the Avatar from end to end, %s s in', (clock) => {
    expect(strollThrough(ride, clock)).toEqual(expect.objectContaining({ x: expect.any(Number) }));
  });
});
