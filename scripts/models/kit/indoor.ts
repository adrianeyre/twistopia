import {
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { block, crystal } from './coaster.ts';
import type { Flat, Point } from './coaster.ts';
import { PAINT, bar, lathe, rounded, tube } from './fairground.ts';
import { ghost } from './figures.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { lettering } from './round.ts';
import { blend, carve, egg, limb, mirrored, sculpt, ball } from './sculpt.ts';

/** Signs and characters for indoor Coasters, whose scenes are inside and whose names are outside. */

/** A number from 0 to 1 that is always the same for the same pair. */
export const rough = (a: number, b: number): number => {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** The name of a Coaster on a board that faces the platform side of its station. */
export function nameOver(
  part: Part,
  text: string,
  look: {
    readonly at: Point;
    readonly height: number;
    readonly colour: string;
    readonly material?: MaterialName;
    /** Left out, the letters stand by themselves. */
    readonly board?: string;
    readonly boardMaterial?: MaterialName;
    readonly edge?: string;
    readonly edgeMaterial?: MaterialName;
  },
  detail: Detail,
): void {
  const { at, height, colour, material = 'glow', board, edge } = look;
  const long = [...text].reduce((sum, each) => sum + (each === ' ' ? 3 : 5.6), 0) * (height / 6);
  const [x, y, z] = at;
  if (board !== undefined) {
    part.add(
      look.boardMaterial ?? 'gloss',
      rounded([0.16, height + 0.55, long + 0.7], 0.06, detail),
      {
        at: [x - 0.14, y, z],
        colour: board,
      },
    );
  }
  if (edge !== undefined) {
    const [up, out] = [height / 2 + 0.3, long / 2 + 0.38];
    for (const side of [-1, 1]) {
      block(
        part,
        look.edgeMaterial ?? 'gold',
        [0.24, 0.1, out * 2 + 0.1],
        [x - 0.12, y + side * up, z],
        edge,
        detail,
      );
      block(
        part,
        look.edgeMaterial ?? 'gold',
        [0.24, up * 2 + 0.1, 0.1],
        [x - 0.12, y, z + side * out],
        edge,
        detail,
      );
    }
  }
  lettering(part, text, { at: [x, y, z], turn: Math.PI / 2, height, colour, material }, detail);
}

const FUR = ['#f3f8fb', '#dcebf4', '#c5dcea'] as const;
const [FACE, DEEP, CLAW] = ['#5f9ec4', '#3a6f98', '#2c3a48'];

/** A tuft of fur: a cone that points the way it was combed. */
function tuft(part: Part, from: Point, to: Point, wide: number, colour: string, detail: Detail) {
  const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const long = Math.hypot(dx, dy, dz);
  const cone = new ConeGeometry(wide, long, pick(detail, 6, 5, 3)).translate(0, long / 2, 0);
  part.add('matte', cone, {
    at: from,
    turn: pointing(dx / long, dy / long, dz / long),
    colour,
    vary: 0.05,
  });
}

/** The angles about X, Y and Z that take +Y to a direction, with no turn about Y. */
export const pointing = (x: number, y: number, z: number): Point => {
  const roll = Math.asin(Math.max(-1, Math.min(1, -x)));
  return [Math.atan2(z, y), 0, roll];
};

/** The head of a yeti, about 2 m across, whose middle is at the origin. It faces +Z. */
export function yetiHead(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.055, 0.09, 0.19);
  const mouth = egg([0, -0.5, 0.86], [0.42, 0.24, 0.4]);
  const head = carve(
    0.05,
    blend(
      0.16,
      egg([0, 0.08, 0], [0.92, 1.02, 0.82]),
      egg([0, -0.34, 0.5], [0.62, 0.5, 0.42]),
      egg([0, -0.72, 0.38], [0.5, 0.26, 0.4]),
      mirrored(limb([0.12, 0.34, 0.74], [0.56, 0.44, 0.56], 0.15, 0.13)),
      mirrored(egg([0.93, 0.12, -0.02], [0.17, 0.25, 0.12])),
      egg([0, -0.02, 0.9], [0.17, 0.12, 0.14]),
    ),
    mouth,
    mirrored(egg([0.33, 0.18, 0.86], [0.19, 0.13, 0.16])),
  );
  part.add(
    'matte',
    sculpt(head, [-1.3, -1.2, -1], [1.3, 1.25, 1.2], cell, (x, y, z) => {
      if (mouth(x, y, z) < 0.05 && z > 0.5) return '#3a1220';
      const isFace = z > 0.42 && (x / 0.66) ** 2 + ((y + 0.12) / 0.72) ** 2 < 1;
      if (isFace) return Math.hypot(Math.abs(x) - 0.33, y - 0.18) < 0.2 ? DEEP : FACE;
      return FUR[y < -0.5 ? 1 : 0];
    }),
  );
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(0.15, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
      at: [side * 0.33, 0.18, 0.72],
      colour: '#ffd94a',
    });
    if (detail < 2) {
      part.add('matte', new SphereGeometry(0.07, 12, 8), {
        at: [side * 0.31, 0.17, 0.83],
        colour: '#141a22',
      });
    }
    // Curved horns.
    part.add(
      'gloss',
      tube(
        [
          [side * 0.6, 0.72, 0.05],
          [side * 0.98, 0.98, 0.02],
          [side * 1.2, 1.36, 0.1],
          [side * 1.12, 1.74, 0.2],
        ],
        0.12,
        detail,
      ),
      { colour: '#6f6355' },
    );
    part.add('gloss', new ConeGeometry(0.12, 0.5, pick(detail, 10, 7, 4)), {
      at: [side * 1.05, 1.95, 0.25],
      turn: [0.25, 0, side * 0.3],
      colour: '#d9cdb4',
    });
    // Tusks from below, and fangs from above.
    part.add('gloss', new ConeGeometry(0.075, 0.42, pick(detail, 10, 7, 4)), {
      at: [side * 0.27, -0.48, 0.94],
      turn: [0.12, 0, side * -0.1],
      colour: '#fff8e2',
    });
  }
  if (detail < 2) {
    for (let tooth = -3; tooth <= 3; tooth++) {
      const tall = tooth === 0 ? 0.1 : Math.abs(tooth) === 2 ? 0.2 : 0.12;
      part.add('gloss', new ConeGeometry(0.05, tall, 8), {
        at: [tooth * 0.1, -0.3 - tall / 2 - Math.abs(tooth) * 0.018, 0.95 - Math.abs(tooth) * 0.03],
        turn: [Math.PI, 0, 0],
        colour: '#fff8e2',
      });
    }
    for (const side of [-1, 1]) {
      part.add('matte', new SphereGeometry(0.035, 8, 6), {
        at: [side * 0.07, -0.04, 1.03],
        colour: '#1d3345',
      });
    }
  }
  // Shaggy fur round the face, over the top and under the chin.
  const count = pick(detail, 30, 18, 9);
  for (const [ring, z, reach, long] of [
    [0, 0.34, 0.95, 0.5],
    [1, 0.0, 0.98, 0.56],
    [2, -0.36, 0.9, 0.6],
  ] as const) {
    for (let index = 0; index < count; index++) {
      const angle = ((index + ring * 0.5) / count) * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      if (ring === 0 && s > -0.35 && Math.abs(c) < 0.72 && s < 0.6) continue;
      const size = long * (0.75 + rough(index, ring) * 0.6);
      const from: Point = [c * reach * 0.9, s * reach + 0.02, z];
      const to: Point = [c * (reach + size * 0.62), s * reach - size * 0.36, z + 0.1 - ring * 0.12];
      tuft(part, from, to, 0.16, FUR[(index + ring) % 3] as string, detail);
    }
  }
  // Fur hangs down the back of his head in rows, so that nobody sees a bald patch.
  const locks = pick(detail, 9, 6, 3);
  for (let row = 0; row < 4; row++) {
    for (let index = 0; index < locks; index++) {
      const x = (index / (locks - 1) - 0.5) * 1.5 + (row % 2 ? 0.08 : -0.08);
      const y = 0.72 - row * 0.4;
      const deep = 0.82 * Math.sqrt(Math.max(0.05, 1 - (x / 0.96) ** 2 - ((y - 0.08) / 1.06) ** 2));
      const long = 0.5 + rough(index, row + 20) * 0.2;
      tuft(
        part,
        [x, y, -deep * 0.92],
        [x * 1.12, y - long, -deep * 0.92 - 0.26],
        0.17,
        FUR[(index + row) % 3] as string,
        detail,
      );
    }
  }
  return part;
}

/** One great hand with claws, palm down, about 1.4 m long. Its wrist is at the origin. */
export function yetiHand(detail: Detail): Part {
  const part = new Part();
  const fingers = [-0.42, -0.14, 0.14, 0.42];
  const hand = blend(
    0.1,
    egg([0, 0, 0.3], [0.5, 0.24, 0.45]),
    ...fingers.map((x) => limb([x, 0, 0.55], [x * 1.25, 0.06, 0.98], 0.15, 0.13)),
    ...fingers.map((x) => limb([x * 1.25, 0.06, 0.98], [x * 1.3, -0.2, 1.24], 0.13, 0.1)),
    limb([0.42, -0.02, 0.1], [0.78, -0.14, 0.5], 0.14, 0.11),
  );
  part.add(
    'matte',
    sculpt(
      hand,
      [-0.9, -0.5, -0.3],
      [1.05, 0.5, 1.5],
      pick(detail, 0.05, 0.085, 0.17),
      (_x, _y, z) => (z > 0.5 ? FACE : (FUR[0] as string)),
    ),
  );
  for (const x of fingers) {
    part.add('gloss', new ConeGeometry(0.075, 0.34, pick(detail, 9, 6, 4)), {
      at: [x * 1.3, -0.36, 1.32],
      turn: [Math.PI - 0.45, 0, 0],
      colour: CLAW,
    });
  }
  for (let index = 0; index < pick(detail, 11, 7, 4); index++) {
    const x = -0.45 + (index / (pick(detail, 11, 7, 4) - 1)) * 0.9;
    tuft(
      part,
      [x, 0.12, 0.1],
      [x * 1.2, 0.12 + rough(index, 2) * 0.1, 0.66],
      0.13,
      FUR[index % 3] as string,
      detail,
    );
  }
  return part;
}

/**
 * A yeti who stands astride whatever is between his feet, with his arms up. He is about 10 m tall,
 * and there is room for a train 5 m wide and 4.5 m high to go between his legs. He faces +Z.
 */
export function yeti(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.17, 0.27, 0.5);
  const body = blend(
    0.7,
    egg([0, 6.7, 0], [2.1, 1.75, 1.45]),
    egg([0, 7.7, 0], [2.3, 1.2, 1.35]),
    mirrored(limb([1.5, 5.9, 0], [3.25, 3.4, 0.25], 1.02, 0.82)),
    mirrored(limb([3.25, 3.4, 0.25], [3.55, 0.75, 0], 0.8, 0.78)),
    mirrored(limb([1.95, 8, 0], [3.5, 8.3, 0.7], 0.86, 0.7)),
    mirrored(limb([3.5, 8.3, 0.7], [3.6, 10.2, 1.5], 0.7, 0.55)),
  );
  part.add(
    'matte',
    sculpt(body, [-5, 0, -2.2], [5, 11.2, 2.8], cell, (x, y, z) => {
      const isBelly = z > 0.7 && (x / 1.35) ** 2 + ((y - 6.9) / 1.4) ** 2 < 1;
      return isBelly ? '#cfe2ee' : (FUR[0] as string);
    }),
  );
  part.join(yetiHead(detail), { at: [0, 9.2, 0.95], size: 1.35, turn: [0.18, 0, 0] });
  for (const side of [-1, 1]) {
    part.join(yetiHand(detail), {
      at: [side * 3.6, 10.2, 1.5],
      turn: [-0.95, 0, side * -0.12],
      size: [side * 1.25, 1.25, 1.25],
    });
    // Broad feet with three toes.
    part.add(
      'matte',
      sculpt(
        blend(
          0.15,
          egg([0, 0.38, 0.35], [0.95, 0.42, 1.25]),
          ...[-0.55, 0, 0.55].map((x) => ball([x, 0.32, 1.5], 0.34)),
        ),
        [-1.3, 0, -1.2],
        [1.3, 1, 2.1],
        cell * 0.8,
        () => FACE,
      ),
      {
        at: [side * 3.6, 0, 0.1],
        turn: [0, side * 0.2, 0],
      },
    );
    if (detail === 2) continue;
    for (const x of [-0.55, 0, 0.55]) {
      part.add('gloss', new ConeGeometry(0.13, 0.45, 8), {
        at: [side * 3.6 + side * 0.3 + x, 0.3, 2.0],
        turn: [Math.PI / 2, 0, 0],
        colour: CLAW,
      });
    }
  }
  // Rows of shaggy fur over the arms, the legs and the chest.
  const rows: readonly (readonly [Point, Point, number, number])[] = [
    [[1.6, 5.6, 0], [3.25, 3.5, 0.2], 0.95, 5],
    [[3.25, 3.4, 0.2], [3.55, 1.0, 0], 0.76, 5],
    [[2.0, 8, 0], [3.5, 8.3, 0.7], 0.76, 4],
    [[3.5, 8.4, 0.7], [3.6, 10, 1.4], 0.6, 4],
  ];
  const round = pick(detail, 11, 7, 0);
  for (const side of [-1, 1]) {
    rows.forEach(([a, b, radius, steps], row) => {
      for (let step = 0; step < steps; step++) {
        const share = (step + 0.5) / steps;
        const middle = a.map(
          (value, axis) => value + ((b[axis] as number) - value) * share,
        ) as unknown as Point;
        for (let index = 0; index < round; index++) {
          const angle = ((index + step * 0.5) / round) * Math.PI * 2;
          const isArm = row === 2;
          const out: Point = isArm
            ? [0, Math.sin(angle) * radius, Math.cos(angle) * radius]
            : [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
          const from: Point = [
            side * (middle[0] + out[0] * 0.86),
            middle[1] + out[1] * 0.86,
            middle[2] + out[2] * 0.86,
          ];
          const to: Point = [
            from[0] + side * out[0] * 0.45,
            from[1] + out[1] * 0.3 - 0.62,
            from[2] + out[2] * 0.45,
          ];
          tuft(part, from, to, 0.2, FUR[(index + step + row) % 3] as string, detail);
        }
      }
    });
  }
  for (let row = 0; row < (detail === 2 ? 0 : 5); row++) {
    for (let index = 0; index < round + 3; index++) {
      const angle = ((index + row * 0.5) / (round + 3)) * Math.PI * 2;
      const [wide, deep] = [2.15 - Math.abs(row - 1) * 0.12, 1.4 - Math.abs(row - 1) * 0.08];
      const y = 8.2 - row * 0.62;
      if (Math.sin(angle) > 0.5 && row > 0 && row < 4) continue;
      const from: Point = [Math.cos(angle) * wide, y, Math.sin(angle) * deep];
      tuft(
        part,
        from,
        [from[0] * 1.14, y - 0.75, from[2] * 1.2],
        0.26,
        FUR[(index + row) % 3] as string,
        detail,
      );
    }
  }
  return part;
}

export interface Stone {
  readonly body: string;
  readonly dark: string;
  readonly trim: string;
  readonly eyes: string;
}

/**
 * A stone guardian in a long robe and a tall helmet, about 4 m tall, with both hands on a sword
 * whose point is on the ground. It stands at the origin and faces +Z.
 */
export function guardian(look: Stone, detail: Detail, arms: 'sword' | 'raised' = 'sword'): Part {
  const part = new Part();
  const { body, dark, trim, eyes } = look;
  const cell = pick(detail, 0.075, 0.12, 0.24);
  const robe = blend(
    0.16,
    limb([0, 0.35, 0], [0, 2.1, 0], 0.68, 0.46),
    egg([0, 2.55, 0], [0.68, 0.55, 0.42]),
    limb([-0.55, 2.85, 0], [0.55, 2.85, 0], 0.27),
    egg([0, 3.35, 0.02], [0.27, 0.34, 0.29]),
  );
  // Folds run down the robe, as if it were cloth and not stone.
  const folded = (x: number, y: number, z: number) =>
    robe(x, y, z) + (y < 2 ? Math.sin(Math.atan2(x, z) * 9) * 0.035 * (1 - y / 2.2) : 0);
  part.add(
    'matte',
    sculpt(folded, [-1.1, 0.02, -0.9], [1.1, 3.85, 0.9], cell, (_x, y, z) =>
      y > 3.05 && z > 0.18 ? dark : y < 0.32 || (y > 1.95 && y < 2.08) ? trim : body,
    ),
  );
  const helm = lathe(
    [
      [0.35, 0],
      [0.37, 0.08],
      [0.33, 0.12],
      [0.32, 0.34],
      [0.2, 0.62],
      [0.06, 0.82],
      [0, 1.0],
    ],
    pick(detail, 20, 12, 7),
  );
  part.add('matte', helm, { at: [0, 3.42, 0], colour: trim });
  for (const side of [-1, 1]) {
    // Shoulder plates, cheek plates and wings on the helmet.
    part.add('matte', new SphereGeometry(0.34, pick(detail, 16, 9, 6), pick(detail, 10, 6, 4)), {
      at: [side * 0.72, 2.92, 0],
      size: [1, 0.66, 0.95],
      colour: trim,
    });
    if (detail < 2) {
      part.add('matte', rounded([0.1, 0.5, 0.34], 0.03, detail), {
        at: [side * 0.29, 3.3, 0.1],
        colour: trim,
      });
      for (let feather = 0; feather < 3; feather++) {
        part.add('matte', rounded([0.05, 0.62 - feather * 0.12, 0.14], 0.02, detail), {
          at: [side * (0.42 + feather * 0.07), 3.86 - feather * 0.13, -0.02 - feather * 0.06],
          turn: [-0.2, 0, side * (-0.32 - feather * 0.22)],
          colour: body,
        });
      }
    }
    part.add('glow', new SphereGeometry(0.055, pick(detail, 10, 7, 4), pick(detail, 7, 5, 3)), {
      at: [side * 0.11, 3.37, 0.27],
      size: [1.3, 0.7, 0.7],
      colour: eyes,
    });
    const hand: Point = arms === 'sword' ? [side * 0.1, 1.95, 0.62] : [side * 0.72, 4.15, 0.62];
    const elbow: Point = arms === 'sword' ? [side * 0.86, 2.2, 0.32] : [side * 1.05, 3.3, 0.35];
    part.add('matte', tube([[side * 0.72, 2.85, 0], elbow, hand], 0.19, detail), { colour: body });
    part.add('matte', new SphereGeometry(0.2, pick(detail, 12, 8, 5), pick(detail, 8, 5, 4)), {
      at: hand,
      colour: dark,
    });
  }
  // A plain round badge on the chest.
  part.add('matte', new CylinderGeometry(0.2, 0.2, 0.08, pick(detail, 20, 12, 6)), {
    at: [0, 2.6, 0.42],
    turn: [Math.PI / 2, 0, 0],
    colour: trim,
  });
  if (arms === 'sword') {
    part.add('matte', rounded([0.17, 1.72, 0.07], 0.02, detail), {
      at: [0, 0.92, 0.72],
      colour: dark,
    });
    part.add('matte', rounded([0.78, 0.13, 0.15], 0.03, detail), {
      at: [0, 1.8, 0.7],
      colour: trim,
    });
    bar(part, 'matte', [0, 1.8, 0.7], [0, 2.3, 0.7], 0.065, dark, detail);
    part.add('matte', new SphereGeometry(0.11, 10, 7), { at: [0, 2.36, 0.7], colour: trim });
  }
  part.add('matte', rounded([1.75, 0.34, 1.7], 0.05, detail), { at: [0, 0.17, 0.1], colour: dark });
  return part;
}

/** A bowl of fire on a pillar. It stands at `at`. */
export function fireBowl(
  part: Part,
  [x, y, z]: Point,
  high: number,
  size: number,
  stone: string,
  detail: Detail,
): void {
  const round = pick(detail, 16, 10, 6);
  part.add(
    'matte',
    lathe(
      [
        [0.3, 0],
        [0.3, 0.1],
        [0.16, 0.2],
        [0.14, high / size - 0.3],
        [0.24, high / size - 0.18],
        [0.5, high / size],
        [0.46, high / size + 0.04],
        [0, high / size - 0.05],
      ],
      round,
    ),
    { at: [x, y, z], size, colour: stone },
  );
  for (let flame = 0; flame < pick(detail, 6, 4, 1); flame++) {
    const angle = flame * 2.4;
    const reach = flame === 0 ? 0 : 0.2 * size;
    const tall = (flame === 0 ? 0.95 : 0.55 + rough(flame, x) * 0.25) * size;
    part.add(
      flame % 2 ? 'glow' : 'bulb',
      new ConeGeometry(0.17 * size, tall, pick(detail, 9, 6, 4)),
      {
        at: [x + Math.cos(angle) * reach, y + high + tall * 0.42, z + Math.sin(angle) * reach],
        turn: [Math.sin(angle) * 0.18, 0, -Math.cos(angle) * 0.18],
        colour: flame % 2 ? '#ff8a2a' : '#ffd070',
      },
    );
  }
}

/** The conductor of a ghost train, in a peaked cap, holding up a lamp. He floats at the origin. */
export function conductor(colour: string, detail: Detail): Part {
  const part = new Part();
  ghost(part, colour, detail, 0.42);
  const round = pick(detail, 20, 12, 6);
  part.add('glow', new CylinderGeometry(0.21, 0.19, 0.13, round), {
    at: [0, 1.68, 0],
    colour: '#2f6f5c',
  });
  part.add('glow', new CylinderGeometry(0.235, 0.235, 0.03, round), {
    at: [0, 1.75, 0],
    colour: '#3f8f76',
  });
  if (detail === 2) return part;
  part.add('gloss', new CylinderGeometry(0.17, 0.2, 0.02, round, 1, false, -1.2, 2.4), {
    at: [0, 1.61, 0.09],
    turn: [0.22, 0, 0],
    colour: '#10221d',
  });
  block(part, 'gold', [0.1, 0.07, 0.02], [0, 1.69, 0.2], PAINT.brass, detail);
  // Brass buttons, a watch chain, and a lamp in his hand.
  for (let button = 0; button < 4; button++) {
    part.add('gold', new SphereGeometry(0.022, 8, 6), {
      at: [0, 1.12 - button * 0.14, 0.27 + button * 0.022],
      colour: PAINT.brass,
    });
  }
  bar(part, 'metal', [0.36, 1.1, 0.5], [0.36, 0.95, 0.52], 0.012, PAINT.iron, detail);
  part.add('metal', new CylinderGeometry(0.05, 0.08, 0.06, 10), {
    at: [0.36, 0.93, 0.52],
    colour: PAINT.iron,
  });
  part.add('bulb', new CylinderGeometry(0.06, 0.06, 0.15, 10), {
    at: [0.36, 0.83, 0.52],
    colour: '#d8ffe9',
  });
  part.add('metal', new CylinderGeometry(0.08, 0.08, 0.04, 10), {
    at: [0.36, 0.74, 0.52],
    colour: PAINT.iron,
  });
  return part;
}

/** Crystals of ice in a clump, tallest in the middle. */
export function iceClump(
  part: Part,
  [x, y, z]: Point,
  size: number,
  detail: Detail,
  seed = 0,
): void {
  const colours = ['#bfeaff', '#7fcdf5', '#e6f9ff'];
  for (let index = 0; index < pick(detail, 6, 4, 2); index++) {
    const angle = index * 2.4 + seed;
    const reach = index === 0 ? 0 : size * 0.18;
    const lean = index === 0 ? 0 : 0.3 + rough(index, seed) * 0.2;
    crystal(
      part,
      [x + Math.cos(angle) * reach, y - 0.05, z + Math.sin(angle) * reach],
      [Math.sin(angle) * lean, 0, -Math.cos(angle) * lean],
      size * (index === 0 ? 1 : 0.5 + rough(index, seed + 3) * 0.3),
      size * 0.13,
      colours[(index + Math.round(seed)) % 3] as string,
      index % 2 ? 'glow' : 'gloss',
    );
  }
}

/** A planet with bands of cloud, and a ring round it if `ring` is given. Its middle is at `at`. */
export function planet(
  part: Part,
  at: Point,
  radius: number,
  look: {
    readonly bands: readonly string[];
    readonly ring?: readonly string[];
    readonly tilt?: Point;
  },
  detail: Detail,
): void {
  const { bands, ring, tilt = [0.35, 0, 0.3] } = look;
  const globe = new SphereGeometry(radius, pick(detail, 48, 24, 10), pick(detail, 36, 18, 8));
  part.add('glow', globe, {
    at,
    turn: tilt,
    colour: (x, y, z) => {
      // Storms bend the bands a little.
      const wave = Math.sin(x * (4 / radius) + z * (3 / radius)) * 0.05 * radius;
      const share = (y + wave) / radius / 2 + 0.5;
      const band = Math.floor(share * bands.length * 2);
      return bands[((band % bands.length) + bands.length) % bands.length] as string;
    },
  });
  ring?.forEach((colour, index) => {
    const reach = radius * (1.42 + index * 0.2);
    part.add(
      'glow',
      new TorusGeometry(reach, radius * 0.075, pick(detail, 6, 5, 3), pick(detail, 72, 36, 14)),
      {
        at,
        turn: [tilt[0] + Math.PI / 2, tilt[1], tilt[2]],
        size: [1, 1, 0.35],
        colour,
      },
    );
  });
}

/** Black rock over a glowing core. Rocks are left out wherever `isClear` says so. */
export function comet(
  part: Part,
  [x, y, z]: Point,
  [wide, high, deep]: Point,
  look: {
    readonly fire: string;
    readonly rocks: readonly string[];
    readonly count: number;
    readonly rock: number;
  },
  detail: Detail,
  isClear: (x: number, y: number, z: number) => boolean = () => false,
): void {
  const { fire, rocks, count, rock } = look;
  const many = Math.round(count * pick(detail, 1, 0.8, 0.45));
  for (let index = 0; index < many; index++) {
    // Points spread evenly over a ball, along a spiral.
    const up = 1 - ((index + 0.5) / many) * 2;
    const angle = index * 2.39996;
    const out = Math.sqrt(1 - up * up);
    const [dx, dy, dz] = [Math.cos(angle) * out, up, Math.sin(angle) * out];
    const at: Point = [x + dx * wide, y + dy * high, z + dz * deep];
    const size = rock * (0.65 + rough(index, 3) * 0.6) * pick(detail, 1, 1.1, 1.45);
    if (isClear(at[0], at[1], at[2])) continue;
    part.add('gloss', new IcosahedronGeometry(size, 0), {
      at,
      turn: [rough(index, 5) * 6, rough(index, 6) * 6, 0],
      size: [1, 0.8 + rough(index, 8) * 0.3, 1],
      colour: rocks[index % rocks.length] as string,
    });
    if (detail === 0 && index % 3 === 0) {
      part.add('glow', new IcosahedronGeometry(size * 0.24, 0), {
        at: [x + dx * wide * 1.1, y + dy * high * 1.1, z + dz * deep * 1.1].map(
          (value, axis) => value + (rough(index, axis + 11) - 0.5) * rock,
        ) as unknown as Point,
        colour: fire,
      });
    }
  }
}

/** Broken slabs that stand up round a hole, as if something had come through from below. */
export function burst(
  part: Part,
  look: {
    readonly radius: Flat;
    readonly count: number;
    readonly size: number;
    readonly colours: readonly string[];
    readonly material: MaterialName;
  },
  detail: Detail,
): void {
  const { radius, count, size, colours, material } = look;
  const many = Math.round(count * pick(detail, 1, 0.75, 0.45));
  for (let index = 0; index < many; index++) {
    const angle = (index / many) * Math.PI * 2 + rough(index, 1) * 0.2;
    const reach = 0.92 + rough(index, 2) * 0.2;
    const tall = size * (0.7 + rough(index, 4) * 0.9);
    const lean = 0.35 + rough(index, 5) * 0.55;
    const slab = rounded([size * 0.95, tall, size * 0.28], size * 0.03, detail);
    slab.rotateX(lean).rotateY(Math.PI / 2 - angle);
    part.add(material, slab, {
      at: [Math.cos(angle) * radius[0] * reach, tall * 0.22, Math.sin(angle) * radius[1] * reach],
      colour: colours[index % colours.length] as string,
      vary: 0.06,
    });
  }
}
