import { describe, expect, it } from 'vitest';
import { createObject, groundTiles, trackOf } from '../building/objects.ts';
import type { PlacedCoaster } from '../building/objects.ts';
import { Ground } from '../building/ground.ts';
import type { Paths } from '../building/paths.ts';
import { tileAt, tileKey } from '../grid.ts';
import { at } from '../testing/parks.ts';
import { TrainRoom, supportsOf } from './supports.ts';

const coaster = createObject(
  1,
  { kind: 'blueprint', definition: 'timber-fang' },
  at(20, 20),
) as PlacedCoaster;

describe('the supports of a wooden Coaster', () => {
  it('hold up the whole track, from the ground', () => {
    const bents = supportsOf(coaster, [coaster], {}, new Ground({}, [coaster], {}));
    const whole = bents.filter(({ legs }) => legs.length > 0);
    expect(whole.length).toBeGreaterThan(80);
    for (const { legs } of whole) for (const { foot } of legs) expect(foot.y).toBe(0);
    // High track is never left hanging.
    trackOf(coaster).frames.forEach(({ position }, index) => {
      if (position.y < 6 || index % 40 !== 0) return;
      const nearest = Math.min(
        ...whole.map(({ top }) => Math.hypot(top.x - position.x, top.z - position.z)),
      );
      expect(nearest).toBeLessThan(6);
    });
  });

  it('have no beams where a train goes', () => {
    const room = new TrainRoom([coaster]);
    const { frames } = trackOf(coaster);
    for (let index = 0; index < frames.length; index += 40) {
      const { position, right } = frames[index] as (typeof frames)[number];
      const at = (side: number, y: number) => ({
        x: position.x + right.x * side,
        y: position.y + y,
        z: position.z + right.z * side,
      });
      expect(room.isClear(at(-3, 0.8), at(3, 0.8))).toBe(false);
      if (position.y < 3) expect(room.isClear(at(-3, 14), at(3, 14))).toBe(true);
    }
  });

  it('never stand on a path, on another object or in the way of lower track', () => {
    const paths: Record<number, Paths[number]> = {};
    for (let x = 0; x < 64; x++)
      paths[tileKey({ x, z: 30 })] = { kind: 'path', level: 0, links: 0 };
    const tree = createObject(2, { kind: 'scenery', definition: 'oak-tree' }, at(46, 22));
    const taken = new Set([
      ...Object.keys(paths).map(Number),
      ...[coaster, tree].flatMap((object) => groundTiles(object).map(tileKey)),
    ]);
    const { frames } = trackOf(coaster);
    const ground = new Ground({}, [coaster, tree], paths);
    for (const { legs } of supportsOf(coaster, [coaster, tree], paths, ground)) {
      for (const { foot, top } of legs) {
        expect(taken.has(tileKey(tileAt(foot.x, foot.z)))).toBe(false);
        for (const {
          position: { x, y, z },
        } of frames) {
          if (y > top.y - 1.2 || Math.abs(x - foot.x) > 5 || Math.abs(z - foot.z) > 5) continue;
          const share = y / top.y;
          const gap = Math.hypot(
            x - (foot.x + (top.x - foot.x) * share),
            z - (foot.z + (top.z - foot.z) * share),
          );
          // Half the width of a train.
          expect(gap).toBeGreaterThan(1.1);
        }
      }
    }
  });
});
