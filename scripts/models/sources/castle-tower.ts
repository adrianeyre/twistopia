import { CylinderGeometry, Shape, SphereGeometry, TorusGeometry } from 'three';
import { bar, flag, lathe, rounded, tube } from '../kit/fairground.ts';
import { cutout, soft } from '../kit/buildings.ts';
import { bush } from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, plaque, polar } from '../kit/round.ts';
import { TURN, making } from '../kit/shows.ts';
import type { Point } from '../kit/shows.ts';
import { tufts, vine } from '../kit/wild.ts';
import {
  IRON,
  STONE,
  bolts,
  flames,
  heap,
  masonry,
  pillow,
  rubble,
  shield,
  slates,
} from '../kit/zones.ts';

/** Six metres square. The door looks towards +Z. */

const BLUE = '#2f5f9e';
const FLOOR = 5.0;
const PARAPET = 5.72;
const [STAIR, STAIR_AT] = [0.66, polar(2.35, 1.72, 0)];

/** The face of the main wall, which spreads out at its foot. */
const wall = (y: number): number => 1.66 + 0.34 * Math.max(0, 1 - y / 1.3) ** 2;

/** An opening with a round top: half as wide as `half * 2`, standing on y = 0. */
const arch = (half: number, high: number): Shape =>
  new Shape()
    .moveTo(-half, 0)
    .lineTo(half, 0)
    .lineTo(half, high - half)
    .absarc(0, high - half, half, 0, Math.PI, false)
    .lineTo(-half, 0);

/** Wedge-shaped stones that go round an arch. */
function surround(part: Part, half: number, high: number, wide: number, detail: Detail): void {
  if (detail === 2) return;
  const stones = pick(detail, 7, 5, 3);
  for (let index = 0; index < stones; index++) {
    const angle = ((index + 0.5) / stones - 0.5) * Math.PI;
    const out = half + wide / 2;
    part.add('matte', pillow((Math.PI * out) / stones - 0.015, wide, 0.12), {
      at: [Math.sin(angle) * out, high - half + Math.cos(angle) * out, 0.1],
      turn: [0, 0, -angle],
      colour: STONE[index % 2 ? 0 : 2],
      vary: 0.05,
    });
  }
  const legs = Math.max(1, Math.round((high - half) / 0.36));
  for (const side of [-1, 1])
    for (let index = 0; index < legs; index++)
      part.add('matte', pillow(wide, (high - half) / legs - 0.015, 0.12), {
        at: [side * (half + wide / 2), ((index + 0.5) / legs) * (high - half), 0.1],
        colour: STONE[(index + (side > 0 ? 1 : 0)) % 4] as string,
        vary: 0.05,
      });
}

/** Oak boards with iron straps, in a stone arch. */
const door = (detail: Detail): Part =>
  making((part) => {
    const [half, high] = [0.52, 1.72];
    surround(part, half, high, 0.2, detail);
    part.add('wood', cutout(arch(half, high), 0.06, detail), {
      at: [0, 0, -0.06],
      colour: '#7a4f2a',
    });
    if (detail === 2) return;
    for (let board = 1; board < 6; board++) {
      const x = -half + (board / 6) * half * 2;
      const top = high - half + Math.sqrt(half * half - x * x);
      part.box('matte', [0.014, top - 0.03, 0.01], { at: [x, top / 2, 0.002], colour: '#40280f' });
    }
    for (const y of [0.42, 1.12]) {
      part.add('metal', rounded([half * 1.9, 0.08, 0.03], 0.01, detail), {
        at: [0, y, 0.015],
        colour: IRON,
      });
      bolts(
        part,
        [-0.38, -0.13, 0.13, 0.38].map((x): Point => [x, y, 0.035]),
        0.026,
        detail,
      );
    }
    part.add('metal', new TorusGeometry(0.075, 0.016, 7, pick(detail, 18, 10, 6)), {
      at: [0.3, 0.8, 0.04],
      colour: IRON,
    });
  });

/** A window with a light behind it, or a narrow slit for an archer. */
const opening = (half: number, high: number, isLit: boolean, detail: Detail): Part =>
  making((part) => {
    surround(part, half, high, 0.13, detail);
    part.add(isLit ? 'glow' : 'matte', cutout(arch(half, high), 0.05, detail), {
      at: [0, 0, 0.01],
      colour: isLit ? '#ffc766' : '#1d1a17',
    });
    if (detail === 2 || !isLit) return;
    bar(part, 'metal', [0, 0, 0.07], [0, high, 0.07], 0.016, IRON, detail);
    bar(part, 'metal', [-half, high * 0.45, 0.07], [half, high * 0.45, 0.07], 0.014, IRON, detail);
    part.add('matte', soft([half * 2 + 0.34, 0.08, 0.3], 0.02, detail), {
      at: [0, -0.04, 0.03],
      colour: '#c2b9a5',
    });
  });

/** The battlements: blocks with gaps between them, on a ring that stands on brackets. */
function battlements(part: Part, detail: Detail): void {
  const out = 1.98;
  const sides = pick(detail, 48, 24, 12);
  around(pick(detail, 18, 12, 0), (angle) => {
    part.add('matte', soft([0.24, 0.4, 0.42], 0.05, detail), {
      at: polar(angle, 1.74, FLOOR - 0.2),
      turn: [0, angle, 0],
      colour: '#a59c89',
      vary: 0.06,
    });
  });
  part.add(
    'matte',
    lathe(
      [
        [1.6, FLOOR - 0.02],
        [out, FLOOR - 0.02],
        [out + 0.05, FLOOR + 0.03],
        [out + 0.05, FLOOR + 0.12],
        [out, FLOOR + 0.16],
      ],
      sides,
    ),
    { colour: '#c2b9a5' },
  );
  masonry(
    part,
    { radius: () => out, from: FLOOR + 0.14, to: PARAPET - 0.12, rows: 2, stones: 20, thick: 0.2 },
    detail,
  );
  // The inside of the ring, and the floor that a guard would walk on.
  part.add(
    'matte',
    lathe(
      [
        [out, PARAPET - 0.12],
        [out - 0.26, PARAPET - 0.12],
        [out - 0.26, FLOOR + 0.16],
        [0, FLOOR + 0.16],
      ],
      sides,
    ),
    { colour: '#8f8776' },
  );
  const blocks = 12;
  around(blocks, (angle, index) => {
    part.add('matte', soft([0.56, 0.42, 0.3], 0.045, detail), {
      at: polar(angle, out - 0.13, PARAPET + 0.07),
      turn: [0, angle, 0],
      colour: STONE[index % 4] as string,
      vary: 0.05,
    });
    if (detail < 2)
      part.add('matte', soft([0.63, 0.07, 0.38], 0.025, detail), {
        at: polar(angle, out - 0.13, PARAPET + 0.31),
        turn: [0, angle, 0],
        colour: '#c2b9a5',
      });
  });
}

/** The room on top, and its roof. */
function lookout(part: Part, detail: Detail): void {
  const [out, from, to] = [1.16, FLOOR + 0.1, 6.55];
  masonry(part, { radius: () => out, from, to, rows: 5, stones: 15, thick: 0.18 }, detail);
  part.add('wood', new CylinderGeometry(out + 0.17, out + 0.05, 0.14, pick(detail, 32, 18, 9)), {
    at: [0, to, 0],
    colour: '#6f4826',
  });
  slates(part, [0, to + 0.03, 0], { radius: out + 0.2, high: 2.05, rows: 8, colour: BLUE }, detail);
  flag(part, [0, to + 2.0, 0], 0.95, '#b3242a', detail);
  for (const angle of [0, TURN / 4, -TURN / 4])
    part.join(opening(0.19, 0.62, true, detail), {
      at: polar(angle, out + 0.02, 5.78),
      turn: [0, angle, 0],
    });
}

/** A thin tower that clings to the side, with the stairs in it. */
function stair(part: Part, detail: Detail): void {
  const [x, , z] = STAIR_AT;
  masonry(
    part,
    { at: [x, 0, z], radius: () => STAIR, from: 1.75, to: 6.35, rows: 13, stones: 9, thick: 0.15 },
    detail,
  );
  // It tapers to a point below, where it grows out of the wall.
  part.add(
    'matte',
    lathe(
      [
        [0, 0.95],
        [0.16, 1.02],
        [0.34, 1.28],
        [0.4, 1.32],
        [0.52, 1.52],
        [0.6, 1.56],
        [STAIR + 0.05, 1.7],
        [STAIR + 0.05, 1.8],
        [STAIR - 0.02, 1.84],
      ],
      pick(detail, 26, 14, 8),
    ),
    { at: [x, 0, z], colour: '#b3aa97' },
  );
  part.add(
    'wood',
    new CylinderGeometry(STAIR + 0.13, STAIR + 0.03, 0.12, pick(detail, 26, 14, 8)),
    {
      at: [x, 6.36, z],
      colour: '#6f4826',
    },
  );
  slates(part, [x, 6.4, z], { radius: STAIR + 0.16, high: 1.45, rows: 7, colour: BLUE }, detail);
  part.add('gold', new SphereGeometry(0.09, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [x, 7.87, z],
    colour: '#e2a93b',
  });
  const facing = Math.atan2(x, z);
  for (const [turn, y] of [
    [facing, 2.5],
    [facing + 0.5, 3.8],
    [facing - 0.3, 5.3],
  ] as const) {
    const [dx, , dz] = polar(turn, STAIR + 0.02, 0);
    part.join(opening(0.07, 0.6, y > 5, detail), { at: [x + dx, y, z + dz], turn: [0, turn, 0] });
  }
}

/** A torch in an iron bracket, on the wall beside the door. */
function torch(part: Part, angle: number, detail: Detail): void {
  const out = wall(1.6);
  const lift = (far: number, y: number) => polar(angle, out + far, y);
  part.add('metal', tube([lift(0, 1.42), lift(0.14, 1.42), lift(0.2, 1.56)], 0.022, detail), {
    colour: IRON,
  });
  part.add(
    'metal',
    lathe(
      [
        [0.03, -0.1],
        [0.05, 0],
        [0.09, 0.14],
      ],
      pick(detail, 14, 8, 5),
    ),
    { at: lift(0.2, 1.62), colour: IRON },
  );
  flames(part, lift(0.2, 1.72), 0.17, detail);
}

function tower(detail: Detail): Part {
  const part = new Part();
  heap(part, [2.9, 0.16, 2.9], ['#8aa35a', '#6e8a45'], detail);
  masonry(
    part,
    {
      radius: wall,
      from: 0,
      to: FLOOR,
      rows: 12,
      stones: 20,
      thick: 0.18,
      skip: (angle, y) => y < 1.95 && Math.min(angle, TURN - angle) < 0.36,
    },
    detail,
  );
  // The wall is cut flat where the door goes in.
  part.add('matte', soft([1.52, 2.16, 0.5], 0.05, detail), {
    at: [0, 1.08, 1.62],
    colour: '#8f8776',
  });
  part.join(door(detail), { at: [0, 0.2, 1.9] });
  part.add('matte', soft([1.8, 0.2, 0.72], 0.04, detail), {
    at: [0, 0.12, 2.12],
    colour: '#b3aa97',
  });
  part.add('matte', soft([1.4, 0.12, 0.4], 0.03, detail), {
    at: [0, 0.1, 2.56],
    colour: '#a59c89',
  });
  shield(part, [0, 2.62, wall(2.6) + 0.02], 0.62, ['#b3242a', '#f0c14b'], detail);
  for (const angle of [-0.62, 0.62]) torch(part, angle, detail);
  for (const [angle, y, isLit] of [
    [0, 3.5, true],
    [TURN / 4 + 0.1, 2.5, true],
    [-TURN / 4, 2.9, true],
    [1.0, 3.9, false],
    [-0.9, 3.9, false],
    [-2.3, 2.0, false],
    [-2.7, 3.6, true],
  ] as const)
    part.join(opening(isLit ? 0.22 : 0.07, isLit ? 0.78 : 0.7, isLit, detail), {
      at: polar(angle, wall(y) + 0.02, y),
      turn: [0, angle, 0],
    });
  battlements(part, detail);
  lookout(part, detail);
  stair(part, detail);
  // A long red banner with a gold edge, on the side that faces the path.
  for (const angle of [-0.45, 0.45]) {
    const cloth = new Shape()
      .moveTo(-0.24, 0)
      .lineTo(-0.24, -1.42)
      .lineTo(0, -1.2)
      .lineTo(0.24, -1.42)
      .lineTo(0.24, 0);
    const set = new Part();
    set.add('cloth', plaque(cloth, 0.03, detail), { colour: '#f0c14b' });
    set.add('cloth', plaque(cloth, 0.03, detail), {
      at: [0, -0.02, 0.012],
      size: [0.84, 0.94, 1],
      colour: '#b3242a',
    });
    bar(set, 'wood', [-0.3, 0.02, 0.01], [0.3, 0.02, 0.01], 0.025, '#6f4826', detail);
    part.join(set, { at: polar(angle, wall(4) + 0.06, 4.5), turn: [0, angle, 0] });
  }
  if (detail < 2)
    for (const [angle, high, lean] of [
      [-1.25, 3.6, 0.16],
      [-1.5, 2.6, -0.14],
      [2.95, 4.2, 0.12],
    ] as const)
      vine(
        part,
        Array.from({ length: 8 }, (_, step) => {
          const share = step / 7;
          return polar(
            angle + Math.sin(share * 5) * lean,
            wall(high * share) + 0.05,
            0.08 + high * share,
          );
        }),
        detail,
        { leaves: 26, size: 0.2, thick: 0.03 },
      );
  bush(part, [-1.75, 0.02, 1.62], 0.55, detail);
  bush(part, [2.2, 0.02, 0.75], 0.5, detail);
  tufts(
    part,
    [
      [1.35, 0.05, 2.2],
      [-1.15, 0.05, 2.35],
      [-2.4, 0.05, 0.4],
      [2.3, 0.05, -0.8],
      [-1.6, 0.05, -1.95],
      [0.6, 0.05, -2.45],
    ],
    detail,
    { tall: 0.34 },
  );
  rubble(
    part,
    [
      [1.75, 1.85, 0.16],
      [2.02, 1.62, 0.1],
      [-2.42, -0.7, 0.18],
      [-2.2, -1.15, 0.11],
      [1.6, -2.1, 0.17],
    ],
    ['#a59c89', '#bdb5a3', '#999181'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: tower(detail) }),
  shading: 0.4,
} satisfies ModelSource;
