import { ConeGeometry, CylinderGeometry } from 'three';
import { block, faceted } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, flag, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

/**
 * A snowy peak in the middle of the spiral. The track passes 14.6 m from its middle, so no part of
 * it reaches further out than 10.2 m.
 */
const [ROCK, DARK, SNOW, SHADE, ICE] = ['#7d8792', '#5d6670', '#f4f9fc', '#cfe0ea', '#a9dcf2'];
const TALL = 27;
/** Lower summits round the main one: where each stands, its height and its width. */
const SPURS = [
  [5.2, 2.6, 15.5, 4.7],
  [-4.6, 4.4, 12, 4.4],
  [-1.6, -5.9, 17.5, 4.5],
] as const;

const rough = (angle: number, v: number): number =>
  Math.sin(angle * 3 + v * 4) * 0.45 +
  Math.sin(angle * 5 - v * 9 + 1.3) * 0.32 +
  Math.sin(angle * 9 + v * 23) * 0.2 +
  Math.sin(angle * 17 - v * 41) * 0.1;

/** How far out the mountain reaches, at an angle and a share of its height. */
function reach(angle: number, v: number): number {
  const slope = (1 - v) ** 0.95 * (8.6 + 1.6 * (1 - v) ** 3);
  return Math.min(10.2, Math.max(0.03, slope * (1 + rough(angle, v) * 0.18)));
}

const surface = (angle: number, v: number): Point => {
  const out = reach(angle, v);
  return [Math.cos(angle) * out, v * TALL, Math.sin(angle) * out];
};

function pine(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  if (detail < 2)
    part.add('wood', new CylinderGeometry(0.1 * size, 0.14 * size, 0.5 * size, 6), {
      at: [x, y + 0.2 * size, z],
      colour: '#6b4a30',
    });
  const layers = pick(detail, 4, 3, 1);
  for (let layer = 0; layer < layers; layer++) {
    const tall = (detail === 2 ? 2.2 : 0.95) * size;
    const wide = (0.75 - layer * 0.16) * size;
    const at: Point = [x, y + (0.8 + layer * 0.48) * size + (detail === 2 ? 0.6 * size : 0), z];
    part.add('leaf', new ConeGeometry(wide, tall, pick(detail, 9, 7, 5)), {
      at,
      colour: '#2f6b4c',
      vary: 0.12,
    });
    if (detail === 0)
      part.add('matte', new ConeGeometry(wide * 0.72, tall * 0.55, 9), {
        at: [x, at[1] + tall * 0.25, z],
        colour: SNOW,
      });
  }
}

function build(detail: Detail): Part {
  const part = new Part();
  const mountain = sheet(
    pick(detail, 96, 48, 20),
    pick(detail, 84, 42, 18),
    (u, v) => surface(u * Math.PI * 2, v),
    true,
  );
  // Snow lies thick near the top, and reaches down the gullies in long tongues.
  const cover = (x: number, y: number, z: number): string => {
    const angle = Math.atan2(z, x);
    const tongue = Math.sin(angle * 7 + y * 0.12) * 2.6 + Math.sin(angle * 13 - y * 0.3) * 1.5;
    const depth = y - 12.5 + tongue;
    if (depth > 1.2 || y < 0.9 + tongue * 0.12) return SNOW;
    if (depth > 0) return SHADE;
    return Math.sin(y * 1.3 + Math.sin(angle * 5) * 1.6) > 0.3 ? DARK : ROCK;
  };
  part.add('matte', faceted(mountain), { colour: cover });
  SPURS.forEach(([sx, sz, tall, wide], index) => {
    const spur = sheet(
      pick(detail, 52, 26, 12),
      pick(detail, 44, 22, 9),
      (u, v) => {
        const angle = u * Math.PI * 2;
        const out = wide * (1 - v) ** 0.9 * (1 + rough(angle + index * 2, v * 0.8) * 0.2) + 0.02;
        return [sx + Math.cos(angle) * out, v * tall, sz + Math.sin(angle) * out];
      },
      true,
    );
    part.add('matte', faceted(spur), { colour: cover });
  });
  // A frozen waterfall runs down one side.
  const [from, to] = [0.44, 0.04];
  const fall = sheet(
    pick(detail, 12, 6, 2),
    pick(detail, 40, 18, 6),
    (u, v) => {
      const angle = 3.6 + (u - 0.5) * (0.16 + v * 0.14);
      const height = from + (to - from) * v;
      const out =
        reach(angle, height) + 0.16 + Math.sin(u * Math.PI) * 0.3 + Math.sin(u * 25 + v * 3) * 0.06;
      return [Math.cos(angle) * out, height * TALL, Math.sin(angle) * out];
    },
    false,
  );
  part.add('glass', fall, { colour: ICE });
  part.add('gloss', clump([1.5, 0.16, 1.1], pick(detail, 26, 14, 7), pick(detail, 8, 5, 3), 0.1), {
    at: [Math.cos(3.6) * 8.9, 0.12, Math.sin(3.6) * 8.9],
    colour: ICE,
  });
  // Pines grow round the foot, and a few cling on higher up.
  const pines = pick(detail, 40, 28, 14);
  for (let index = 0; index < pines; index++) {
    const angle = index * 2.4;
    const v = index % 3 === 0 ? 0.1 + ((index * 0.31) % 1) * 0.24 : 0.015;
    if (Math.abs(((angle - 3.6 + Math.PI * 9) % (Math.PI * 2)) - Math.PI) < 0.3) continue;
    const [x, y, z] = surface(angle, v);
    const inward = 0.86;
    pine(part, [x * inward, y - 0.1, z * inward], 0.95 + ((index * 0.618) % 1) * 0.65, detail);
  }
  // A hut on a ledge, with a light in its window, and a rope up to the flag on the summit.
  const angle = 0.9;
  const [x, y, z] = surface(angle, 0.55);
  const hut = new Part();
  block(hut, 'wood', [2.0, 1.2, 1.6], [0, 0.6, 0], '#8a5a38', detail);
  hut.add(
    'wood',
    cutout(
      polygon([
        [-1.15, 1.1],
        [1.15, 1.1],
        [0, 2.1],
      ]),
      1.9,
      detail,
    ),
    { at: [0, 0, -0.95], colour: '#74452b' },
  );
  for (const side of [-1, 1])
    hut.box('matte', [1.75, 0.16, 2.1], {
      at: [side * 0.66, 1.72, 0],
      turn: [0, 0, -side * 0.71],
      colour: SNOW,
    });
  block(hut, 'glow', [0.45, 0.45, 0.06], [-0.45, 0.72, 0.8], '#ffd58a', detail);
  block(hut, 'gloss', [0.45, 0.85, 0.06], [0.4, 0.45, 0.8], '#c43d32', detail);
  block(hut, 'matte', [0.3, 0.7, 0.3], [0.55, 2.05, -0.3], DARK, detail);
  hut.add('matte', clump([2.0, 0.8, 1.7], pick(detail, 14, 9, 6), pick(detail, 8, 5, 4), 0.15), {
    at: [0, -0.68, 0],
    colour: SNOW,
  });
  part.join(hut, { at: [x * 0.8, y + 0.3, z * 0.8], turn: [0, Math.PI / 2 - angle, 0] });
  flag(part, [0, TALL - 0.6, 0], 2.0, PAINT.red, detail);
  if (detail < 2) {
    let last: Point | undefined;
    for (let step = 0; step < 9; step++) {
      const [px, py, pz] = surface(angle - 0.25 - step * 0.05, 0.57 + step * 0.047);
      const post: Point = [px, py + 0.7, pz];
      bar(part, 'wood', [px, py - 0.4, pz], post, 0.05, '#6b4a30', detail);
      if (last) bar(part, 'cloth', last, post, 0.025, '#e07b35', detail);
      last = post;
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
