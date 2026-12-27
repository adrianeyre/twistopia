import { CylinderGeometry } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import type { DefinitionFor } from '../../../src/simulation/content/schema.ts';
import { PAINT, archway, bar, planks, steps } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { rails } from './rooms.ts';

/** The part of a dark ride that stands outside: a platform beside the track, and its doors. */

export interface Station {
  /** Where people go up and come down, across the front. */
  readonly ways: readonly [entrance: number, exit: number];
  readonly long: number;
  /** The near and far edges of the platform. */
  readonly from: number;
  readonly to: number;
  readonly front: number;
  readonly top: number;
  readonly planking: string;
  readonly skirt?: string;
}

/** A platform with steps, level with the floor of the cars, and arches where people come and go. */
export function station(
  part: Part,
  { ways, long, from, to, front, top, planking, skirt = PAINT.darkOak }: Station,
  detail: Detail,
): void {
  const middle = (from + to) / 2;
  planks(part, [0, top, middle], [long, to - from], planking, detail);
  for (const z of [from + 0.05, to - 0.05]) {
    part.box('wood', [long, top - 0.08, 0.1], { at: [0, top / 2, z], colour: skirt });
  }
  for (const side of [-1, 1]) {
    part.box('wood', [0.1, top - 0.08, to - from], {
      at: [(side * long) / 2 - side * 0.05, top / 2, middle],
      colour: skirt,
    });
  }
  ways.forEach((x, index) => {
    steps(part, { x, front: front - 0.15, back: to, width: 1.5, top }, planking, detail);
    archway(part, [x, 0, front], index === 0, detail);
  });
}

/** The track outside the building, as far as `edge`. */
export const outsideRails = (
  part: Part,
  motion: DefinitionFor<'dark-ride'>['motion'],
  edge: number,
  detail: Detail,
  colours?: { readonly rail: string; readonly bed: string },
): void => rails(part, motion, detail, (_x, z) => z > edge, colours);

/** Gaps in the front fence at each way in and out, as runs of points for a fence of any kind. */
export function frontRuns(
  half: number,
  z: number,
  ways: readonly number[],
  gap = 0.85,
): [number, number][][] {
  const runs: [number, number][][] = [];
  let from = -half;
  for (const x of [...ways].sort((a, b) => a - b)) {
    runs.push([
      [from, z],
      [x - gap, z],
    ]);
    from = x + gap;
  }
  runs.push([
    [from, z],
    [half, z],
  ]);
  return runs;
}

/** A fence of posts and round rails, for places too rough for iron. */
export function logFence(
  part: Part,
  runs: readonly (readonly (readonly [number, number])[])[],
  {
    colour,
    high = 1,
    thick = 0.055,
    material = 'wood',
  }: {
    readonly colour: string;
    readonly high?: number;
    readonly thick?: number;
    readonly material?: MaterialName;
  },
  detail: Detail,
): void {
  for (const run of runs) {
    run.slice(1).forEach((end, index) => {
      const start = run[index] as readonly [number, number];
      const long = Math.hypot(end[0] - start[0], end[1] - start[1]);
      const count = Math.max(1, Math.round(long / 1.4));
      const place = (share: number): [number, number] => [
        start[0] + (end[0] - start[0]) * share,
        start[1] + (end[1] - start[1]) * share,
      ];
      for (const y of [high * 0.45, high * 0.88]) {
        bar(
          part,
          material,
          [start[0], y, start[1]],
          [end[0], y, end[1]],
          thick * 0.8,
          colour,
          detail === 0 ? 1 : detail,
        );
      }
      for (let post = 0; post <= count; post++) {
        const [x, z] = place(post / count);
        part.add(
          material,
          new CylinderGeometry(thick, thick * 1.15, high + 0.1, pick(detail, 8, 6, 4)),
          { at: [x, (high + 0.1) / 2, z], colour, vary: 0.12 },
        );
      }
    });
  }
}
