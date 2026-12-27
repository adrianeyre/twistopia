import { readFileSync } from 'node:fs';
import type { Node } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';
import type { PendulumMotion } from '../src/simulation/content/schema.ts';
import { rideDefinition } from '../src/simulation/content/catalogue.ts';
import { LARGEST_RIDE_BYTES, factsOf, findModelProblems, rideSubject } from './model-rules.ts';
import type { ModelFacts } from './model-rules.ts';
import { createIO } from './models/pipeline.ts';

const levels = (...triangles: number[]): ModelFacts => ({
  bytes: 1000,
  levels: triangles.map((count) => ({ triangles: count, parts: ['static', 'swing'] })),
});
const galleon = rideSubject(rideDefinition('pirate-galleon'));
const check = (facts: ModelFacts) =>
  findModelProblems([galleon], new Map([['pirate-galleon', facts]]));

describe('the model rules', () => {
  it('accept a model with three levels that get simpler', () => {
    expect(check(levels(900, 300, 50))).toEqual([]);
  });

  it('reject a Ride whose models add up to more than 5 MB', () => {
    expect(check({ ...levels(900, 300, 50), bytes: LARGEST_RIDE_BYTES + 1 })).toEqual([
      expect.stringContaining('The limit is 5 MB'),
    ]);
  });

  it('reject too few levels, levels that are no simpler, and missing files', () => {
    expect(check(levels(900, 300))).toEqual([expect.stringContaining('2 detail levels')]);
    expect(check(levels(900, 300, 300))).toEqual([expect.stringContaining('not simpler')]);
    expect(findModelProblems([galleon], new Map())).toEqual([expect.stringContaining('missing')]);
  });

  it('reject a model without the moving parts that its engine turns', () => {
    const { bytes, levels: all } = levels(900, 300, 50);
    const still = { bytes, levels: all.map((level) => ({ ...level, parts: ['static'] })) };
    expect(check(still)[0]).toContain('no "swing" part');
  });
});

describe('the Pirate Galleon model', () => {
  it('never lets the ship touch its frame, at any angle', async () => {
    const document = await (await createIO()).read('public/models/pirate-galleon.glb');
    expect(
      factsOf(document, readFileSync('public/models/pirate-galleon.glb').length).levels,
    ).toHaveLength(3);
    const { axleHeight } = rideDefinition('pirate-galleon').motion as PendulumMotion;
    /** The distance of each corner from the axle, and how far it is to the side. */
    const corners = (level: Node, part: string, axle: number) => {
      const found: { reach: number; side: number }[] = [];
      const node = level.listChildren().find((child) => child.getName() === part);
      node?.traverse((child) => {
        const matrix = child.getWorldMatrix();
        for (const primitive of child.getMesh()?.listPrimitives() ?? []) {
          const positions = primitive.getAttribute('POSITION');
          const point = [0, 0, 0];
          for (let index = 0; index < (positions?.getCount() ?? 0); index++) {
            positions?.getElement(index, point);
            const [x = 0, y = 0, z = 0] = point;
            const at = (row: number) =>
              (matrix[row] ?? 0) * x +
              (matrix[row + 4] ?? 0) * y +
              (matrix[row + 8] ?? 0) * z +
              (matrix[row + 12] ?? 0);
            found.push({ reach: Math.hypot(at(0), at(1) - axle), side: Math.abs(at(2)) });
          }
        }
      });
      return found;
    };
    for (const level of document
      .getRoot()
      .listNodes()
      .filter((node) => /^lod/.test(node.getName()))) {
      const ship = corners(level, 'swing', 0);
      expect(ship.length).toBeGreaterThan(100);
      // The ship's widest place in each ring round the axle, ten centimetres deep.
      const widest: number[] = [];
      for (const { reach, side } of ship) {
        const ring = Math.floor(reach * 10);
        widest[ring] = Math.max(widest[ring] ?? 0, side);
      }
      for (const { reach, side } of corners(level, 'static', axleHeight)) {
        // The ship hangs from the axle itself, so they meet in the middle.
        if (reach < 1.5) continue;
        expect(side, `${reach.toFixed(2)} m from the axle`).toBeGreaterThan(
          widest[Math.floor(reach * 10)] ?? -1,
        );
      }
    }
  });
});
