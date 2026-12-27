import {
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  SphereGeometry,
} from 'three';
import { PAINT, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { COUNTER, menuBoard } from '../kit/kiosk.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { spread } from '../kit/plants.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { bend, plinth } from '../kit/stands.ts';
import { slush } from '../kit/treats.ts';

/** An igloo of ice blocks, with a penguin on top who is enjoying a slush. */

const [WIDE, TALL] = [1.3, 1.5];
/** The dome stands on a round wall of ice up to the counter. */
const FOOT = COUNTER - 0.04;
/** Half the angle of the hatch, and how high it goes as a share of the dome. */
const [GAP, HATCH] = [0.82, 0.56];

type Point = [number, number, number];
const onDome = (angle: number, share: number, lift: number): Point => {
  const up = (share * Math.PI) / 2;
  const out = Math.cos(up) * (WIDE + lift);
  return [Math.sin(angle) * out, FOOT + Math.sin(up) * (TALL + lift), Math.cos(angle) * out];
};

/** One block of ice. Its corners are pulled in, so that the joints show as dark lines. */
function block(a: number, b: number, low: number, high: number): BufferGeometry {
  const inset = 0.014;
  const corners = [
    [a + inset, low + inset * 0.7],
    [b - inset, low + inset * 0.7],
    [b - inset, high - inset * 0.7],
    [a + inset, high - inset * 0.7],
  ] as const;
  const [outer, inner] = [0.05, 0.0].map((lift) =>
    corners.map(([angle, share]) =>
      onDome(lift ? angle : angle + Math.sign((a + b) / 2 - angle) * -inset, share, lift),
    ),
  ) as [Point[], Point[]];
  const positions: number[] = [];
  const face = (...points: Point[]) => {
    const [p, q, r, s] = points as [Point, Point, Point, Point];
    for (const point of [p, q, r, p, r, s]) positions.push(...point);
  };
  face(...outer);
  for (let side = 0; side < 4; side++) {
    const next = (side + 1) % 4;
    face(inner[side] as Point, inner[next] as Point, outer[next] as Point, outer[side] as Point);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const ICE = ['#d9f0fb', '#c6e6f6', '#e8f7fd', '#b9def2'];

function igloo(part: Part, detail: Detail): void {
  const smooth = (
    gap: number,
    from: number,
    to: number,
    lift: number,
    colour: string,
    inside: boolean,
  ) =>
    part.add(
      'gloss',
      sheet(
        pick(detail, 36, 20, 12),
        pick(detail, 8, 5, 3),
        (u, v) => onDome(gap + u * (Math.PI * 2 - gap * 2), from + (to - from) * v, lift),
        inside,
      ),
      { colour },
    );
  const joint = detail === 2 ? '#cfeaf7' : '#8fc3de';
  smooth(GAP, 0, HATCH, 0.004, joint, false);
  smooth(0, HATCH, 1, 0.004, joint, false);
  smooth(GAP, 0, HATCH, -0.1, '#a9d6ec', true);
  smooth(0, HATCH, 1, -0.1, '#a9d6ec', true);
  if (detail < 2) {
    const rows = 6;
    for (let row = 0; row < rows; row++) {
      const [low, high] = [row / rows, (row + 1) / rows].map((share) => share * 0.94) as [
        number,
        number,
      ];
      const count = Math.max(5, Math.round(17 * Math.cos((low * Math.PI) / 2)));
      for (let index = 0; index < count; index++) {
        const offset = (row % 2) * 0.5;
        const [a, b] = [index + offset, index + offset + 1].map(
          (each) => (each / count) * Math.PI * 2,
        ) as [number, number];
        const middle = Math.atan2(Math.sin((a + b) / 2), Math.cos((a + b) / 2));
        const half = (b - a) / 2;
        if (high <= HATCH + 0.02 && Math.abs(middle) < GAP) {
          // Blocks beside the hatch are cut to fit.
          if (Math.abs(middle) + half <= GAP + 0.05) continue;
          const side = Math.sign(middle);
          const [from, to] = side > 0 ? [GAP, middle + half] : [middle - half, -GAP];
          part.add('gloss', block(from, to, low, high), {
            colour: ICE[index % 4] as string,
            vary: 0.05,
          });
          continue;
        }
        if (high <= HATCH + 0.02 && Math.abs(middle) - half < GAP) {
          const side = Math.sign(middle);
          const [from, to] = side > 0 ? [GAP, middle + half] : [middle - half, -GAP];
          part.add('gloss', block(from, to, low, high), {
            colour: ICE[index % 4] as string,
            vary: 0.05,
          });
          continue;
        }
        part.add('gloss', block(a, b, low, high), {
          colour: ICE[Math.floor(random() * 4)] as string,
          vary: 0.05,
        });
      }
    }
  }
  bend(
    part,
    {
      material: 'gloss',
      colour: '#a9d6ec',
      radius: [WIDE, WIDE],
      from: 0.14,
      to: FOOT,
      thick: 0.1,
    },
    detail,
  );
  if (detail === 2) return;
  for (let row = 0; row < 2; row++) {
    const count = 15;
    for (let index = 0; index < count; index++) {
      const angle = ((index + (row % 2) * 0.5) / count) * Math.PI * 2;
      const size = (WIDE * Math.PI * 2) / count;
      part.add('gloss', rounded([size - 0.03, (FOOT - 0.14) / 2 - 0.03, 0.08], 0.022, detail), {
        at: [
          Math.sin(angle) * WIDE,
          0.14 + (row + 0.5) * ((FOOT - 0.14) / 2),
          Math.cos(angle) * WIDE,
        ],
        turn: [0, angle, 0],
        colour: ICE[Math.floor(random() * 4)] as string,
        vary: 0.05,
      });
    }
  }
}

function hatch(part: Part, detail: Detail): void {
  bend(
    part,
    {
      material: 'gloss',
      colour: PAINT.white,
      radius: [WIDE + 0.24, WIDE + 0.24],
      from: FOOT,
      to: COUNTER + 0.03,
      thick: 0.52,
      only: GAP + 0.06,
    },
    detail,
  );
  // Icicles hang over the hatch. They are high enough to walk under.
  const count = pick(detail, 19, 11, 5);
  for (let index = 0; index < count; index++) {
    const angle = ((index + 0.5) / count - 0.5) * GAP * 2;
    const [x, y, z] = onDome(angle, HATCH, 0.035);
    const long = 0.12 + 0.17 * Math.abs(Math.sin(index * 2.3));
    part.add('gloss', new ConeGeometry(0.036, long, pick(detail, 8, 5, 3)), {
      at: [x, y - long / 2 + 0.03, z],
      turn: [Math.PI, 0, 0],
      colour: '#eefaff',
    });
  }
  if (detail === 2) return;
  // Two machines, with paddles turning in bright tanks.
  for (const [x, colour, light] of [
    [-0.42, '#2a7fd0', '#6fb4ec'],
    [0.02, '#e2433c', '#f58a80'],
  ] as const) {
    const at: Point = [x, COUNTER + 0.03, 0.82];
    part.add('gloss', rounded([0.36, 0.16, 0.4], 0.03, detail), {
      at: [at[0], at[1] + 0.08, at[2]],
      colour: '#eef3f5',
    });
    part.add('gloss', rounded([0.32, 0.4, 0.34], 0.05, detail), {
      at: [at[0], at[1] + 0.37, at[2]],
      colour: (_x, y) => (y > at[1] + 0.47 ? '#eaf6fb' : colour),
    });
    part.add(
      'gloss',
      tube(
        Array.from({ length: 14 }, (_, index): Point => {
          const angle = (index / 13) * Math.PI * 4;
          return [
            at[0] + (index / 13 - 0.5) * 0.24,
            at[1] + 0.33 + Math.sin(angle) * 0.1,
            at[2] + 0.165 + Math.cos(angle) * 0.012,
          ];
        }),
        0.016,
        2,
      ),
      { colour: light },
    );
    part.add('metal', rounded([0.34, 0.05, 0.36], 0.015, detail), {
      at: [at[0], at[1] + 0.595, at[2]],
      colour: '#c5ccd0',
    });
    part.add('metal', new CylinderGeometry(0.02, 0.02, 0.1, 8), {
      at: [at[0], at[1] + 0.14, at[2] + 0.23],
      colour: '#9aa3ab',
    });
    part.add('gloss', rounded([0.05, 0.07, 0.03], 0.01, detail), {
      at: [at[0], at[1] + 0.21, at[2] + 0.25],
      colour: '#26282b',
    });
  }
  for (const [index, x] of [0.4, 0.58].entries()) {
    part.join(slush(index === 0 ? detail : 1), {
      at: [x, COUNTER + 0.14, 1.12 - index * 0.14],
      turn: [0, index * 2.5, 0],
      size: 1.8,
    });
  }
  menuBoard(part, [1.2, 1.55, 0.9], 0.92, detail);
}

function penguin(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.026, 0.05, 0.11);
  const body = blend(
    0.09,
    egg([0, 0.32, 0], [0.25, 0.33, 0.23]),
    ball([0, 0.72, 0.02], 0.185),
    limb([0, 0.08, -0.2], [0, 0.04, -0.3], 0.07, 0.03),
    limb([-0.22, 0.46, 0], [-0.36, 0.2, 0.03], 0.07, 0.04),
    // One wing holds a cup out in front.
    limb([0.22, 0.46, 0.02], [0.33, 0.42, 0.24], 0.07, 0.05),
  );
  part.add(
    'gloss',
    sculpt(body, [-0.5, -0.06, -0.42], [0.5, 1.0, 0.42], cell, (x, y, z) => {
      const isFront = z > 0.06 && Math.abs(x) < 0.19;
      if (y < 0.56 && isFront && Math.hypot(x / 0.19, (y - 0.3) / 0.28) < 1) return '#f7f7f2';
      if (y >= 0.56 && z > 0.06 && Math.hypot((Math.abs(x) - 0.07) / 0.085, (y - 0.72) / 0.1) < 1)
        return '#f7f7f2';
      return '#222b3a';
    }),
  );
  const mouth = mirrored(egg([0, 0.68, 0.2], [0.055, 0.03, 0.1]));
  part.add(
    'gloss',
    sculpt(mouth, [-0.1, 0.6, 0.05], [0.1, 0.76, 0.34], cell * 0.6, () => '#f0962b'),
  );
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.11, pick(detail, 14, 8, 5), pick(detail, 8, 5, 3)), {
      at: [side * 0.13, 0.02, 0.12],
      size: [1, 0.4, 1.4],
      colour: '#f0962b',
    });
    if (detail < 2) {
      part.add('gloss', new SphereGeometry(0.026, 10, 8), {
        at: [side * 0.07, 0.755, 0.18],
        colour: '#10131a',
      });
    }
  }
  // A scarf, with one end blown over its shoulder.
  part.add(
    'cloth',
    lathe(
      [
        [0.17, 0.52],
        [0.215, 0.54],
        [0.215, 0.6],
        [0.17, 0.62],
      ],
      pick(detail, 24, 12, 7),
    ),
    { colour: PAINT.red },
  );
  part.add('cloth', rounded([0.1, 0.3, 0.035], 0.012, detail), {
    at: [-0.12, 0.42, 0.22],
    turn: [-0.12, 0, -0.12],
    colour: PAINT.red,
  });
  part.join(slush(detail === 0 ? 1 : 2), { at: [0.35, 0.49, 0.33], turn: [0, 0, 0.1], size: 1.9 });
  return part;
}

function stall(detail: Detail): Part {
  const part = new Part();
  plinth(part, 1.46, '#e6eef2', detail);
  igloo(part, detail);
  hatch(part, detail);
  // Snow that has settled round the foot and on the crown.
  for (let index = 0; index < pick(detail, 9, 6, 0); index++) {
    const angle = 1.1 + index * (4.1 / pick(detail, 8, 5, 1));
    part.add(
      'matte',
      new SphereGeometry(spread(0.16, 0.26), pick(detail, 14, 8, 0), pick(detail, 8, 5, 0)),
      {
        at: [Math.sin(angle) * 1.34, 0.13, Math.cos(angle) * 1.34],
        size: [1.15, 0.5, 0.7],
        turn: [0, angle, 0],
        colour: '#fbfdff',
      },
    );
  }
  const crown = FOOT + TALL;
  part.add('matte', new SphereGeometry(0.5, pick(detail, 22, 12, 7), pick(detail, 10, 6, 4)), {
    at: [0, crown - 0.02, 0],
    size: [1, 0.24, 1],
    colour: '#fbfdff',
  });
  part.join(penguin(detail), { at: [0, crown + 0.08, 0], size: 1.05 });
  return part;
}

export default {
  build: (detail) => ({ static: stall(detail) }),
  shading: 0.4,
} satisfies ModelSource;
