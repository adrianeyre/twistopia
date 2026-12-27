import { anemone, coral, pool, ripple, starfish, tentacle } from '../kit/boats.ts';
import type { Point } from '../kit/coaster.ts';
import { tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';

/** A giant crab that stands over the channel, in a rock pool. Boats need 4 m of height under it. */
const [RED, DARK, PALE, SAND] = ['#ee5a3c', '#c23c2a', '#ffc9a0', '#ecd9ae'];
const [WATER, FOAM] = ['#45b3bd', '#f2fbfa'];
const LEVEL = 0.2;

function body(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.5,
    egg([0, 6.05, 0], [4.3, 1.45, 2.75]),
    egg([0, 6.6, -0.3], [3.4, 1.3, 2.2]),
    // Knobbly points along the edge of its shell.
    ...[-3, -2, -1, 1, 2, 3].map((side) =>
      ball([side * 1.25, 6.35 - Math.abs(side) * 0.06, 2.4 - side * side * 0.13], 0.34),
    ),
    mirrored(ball([4.0, 6.2, 0.3], 0.5)),
    mirrored(limb([1.0, 6.9, 1.9], [1.15, 8.3, 2.5], 0.26, 0.2)),
  );
  part.add(
    'gloss',
    sculpt(form, [-4.9, 4.3, -3.3], [4.9, 8.9, 3.4], pick(detail, 0.17, 0.33, 0.7), (x, y, z) => {
      if (y < 5.35) return PALE;
      const spot = Math.sin(x * 2.1) * Math.sin(z * 2.4 + 1) * Math.sin(y * 1.3);
      return spot > 0.45 && y > 6.6 ? '#ff8a62' : y < 5.6 ? DARK : RED;
    }),
  );
  for (const side of [-1, 1]) {
    const eye: Point = [side * 1.15, 8.75, 2.55];
    part.add('gloss', blob(detail, 24), { at: eye, size: 0.62, colour: '#fffaf0' });
    part.add('gloss', blob(detail, 18), {
      at: [eye[0] - side * 0.08, eye[1] - 0.04, eye[2] + 0.36],
      size: [0.33, 0.38, 0.3],
      colour: '#1d2430',
    });
    if (detail < 2) {
      part.add('gloss', blob(detail, 10), {
        at: [eye[0] + 0.06, eye[1] + 0.16, eye[2] + 0.62],
        size: 0.09,
        colour: '#ffffff',
      });
      // Rosy cheeks.
      part.add('gloss', blob(detail, 14), {
        at: [side * 1.95, 6.05, 2.36],
        turn: [0, side * 0.45, 0],
        size: [0.42, 0.28, 0.12],
        colour: '#ffa08a',
      });
    }
  }
  part.add(
    'gloss',
    tube(
      [
        [-1.15, 6.02, 2.62],
        [-0.6, 5.72, 2.78],
        [0, 5.62, 2.83],
        [0.6, 5.72, 2.78],
        [1.15, 6.02, 2.62],
      ],
      0.09,
      detail,
    ),
    { colour: '#7a1f1a' },
  );
  return part;
}

/** A claw held up, open, facing the boats that come down the drop. */
function claw(detail: Detail, isBig: boolean): Part {
  const part = new Part();
  const form = carve(
    0.12,
    blend(
      0.25,
      egg([0, 0.9, 0], [0.95, 1.15, 0.6]),
      limb([-0.45, 1.5, 0], [-0.72, 2.7, 0], 0.5, 0.12),
      limb([0.5, 1.5, 0], [0.5, 2.45, 0], 0.36, 0.1),
    ),
    slab([0.02, 2.4, 0], [0.16, 0.9, 1], 0.1),
  );
  part.add(
    'gloss',
    sculpt(form, [-1.6, -0.5, -0.9], [1.4, 3.1, 0.9], pick(detail, 0.1, 0.2, 0.42), (_, y) =>
      y > 2.15 ? '#fff1dd' : y < 0.35 ? DARK : RED,
    ),
  );
  if (detail < 2 && isBig) {
    for (const y of [1.75, 2.02, 2.28]) {
      part.add('gloss', blob(detail, 8), { at: [-0.22, y, 0.02], size: 0.1, colour: '#fff1dd' });
      part.add('gloss', blob(detail, 8), { at: [0.24, y, 0.02], size: 0.09, colour: '#fff1dd' });
    }
  }
  return part;
}

function build(detail: Detail): Part {
  const part = new Part();
  pool(
    part,
    { half: [9.1, 6.2], water: WATER, foam: FOAM, rocks: ['#c9a878', SAND], level: LEVEL },
    detail,
  );
  part.join(body(detail));
  const leg = (path: Point[], from: number, to: number) =>
    tentacle(
      part,
      { path, from, to, belly: [0, -1, 0], skin: RED, pale: DARK, suckers: 0 },
      detail,
    );
  const elbow = (at: Point, size: number) =>
    part.add('gloss', blob(detail, 18), { at, size, colour: DARK });
  for (const side of [-1, 1]) {
    for (const [z, reach] of [
      [-1.9, 7.4],
      [0, 8.2],
      [1.7, 7.5],
    ] as const) {
      const spread = z * 1.55;
      const knee: Point = [side * (reach - 1.5), 7.0, spread * 0.85];
      leg([[side * 3.3, 6.0, z * 0.75], [side * 4.6, 6.75, z * 0.8], knee], 0.42, 0.36);
      elbow(knee, 0.46);
      leg(
        [knee, [side * (reach - 0.5), 4.4, spread * 0.95], [side * reach, 0.05, spread]],
        0.38,
        0.1,
      );
      if (detail < 2) ripple(part, [side * reach, LEVEL + 0.01, spread], 0.34, FOAM, detail);
    }
    // The arms, and a claw on the end of each.
    const wrist: Point = [side * 5.7, 5.7, 4.5];
    leg(
      [
        [side * 3.1, 6.0, 1.7],
        [side * 4.9, 5.4, 2.6],
        [side * 6.2, 5.0, 3.6],
      ],
      0.42,
      0.36,
    );
    elbow([side * 6.2, 5.0, 3.6], 0.44);
    leg([[side * 6.2, 5.0, 3.6], [side * 6.0, 5.3, 4.2], wrist], 0.36, 0.3);
    part.join(claw(detail, side < 0), {
      at: [wrist[0], wrist[1] + 0.1, wrist[2]],
      turn: [0.12, 0, side * 0.16],
      size: side < 0 ? 1.12 : 0.92,
    });
  }
  // What lives in the pool.
  const pinks = ['#f06a9a', '#ffd3e2'] as const;
  const greens = ['#4fae7a', '#c8f0a0'] as const;
  for (const [x, z, size, kind] of [
    [-3.4, 4.2, 0.85, 0],
    [-4.6, -3.7, 0.95, 1],
    [3.7, -4.2, 0.8, 0],
    [4.4, 3.4, 0.7, 1],
    [-6.6, 2.2, 0.7, 1],
    [6.7, -2.0, 0.75, 0],
  ] as const) {
    anemone(part, [x, LEVEL - 0.05, z], size, kind ? greens : pinks, detail);
  }
  for (const [x, z, tall, colour] of [
    [-7.4, -1.6, 2.4, '#ff7f9f'],
    [7.6, 0.9, 2.2, '#ffa53c'],
    [-2.9, -5.0, 1.7, '#ffa53c'],
    [3.0, 5.0, 1.5, '#b06ad8'],
    [-5.4, 4.6, 1.5, '#b06ad8'],
    [5.6, -4.3, 1.9, '#ff7f9f'],
  ] as const) {
    coral(part, [x, LEVEL - 0.1, z], tall, colour, detail);
  }
  for (const [x, z, size, colour] of [
    [-2.5, 2.6, 0.75, '#ffb52e'],
    [2.6, -2.4, 0.8, '#8a5fd0'],
    [-8.2, 3.2, 0.7, '#ff7a4a'],
    [8.2, 2.9, 0.75, '#ffb52e'],
  ] as const) {
    starfish(part, [x, Math.abs(x) > 8 ? 0.62 : LEVEL, z], [0, x, 0], size, colour, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.45,
} satisfies ModelSource;
