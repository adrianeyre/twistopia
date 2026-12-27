import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
} from 'three';
import { PAINT, sheet, tube } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource, Placing } from '../kit/part.ts';

/** Rubbish dropped on a path. Many of these are drawn at once, so every triangle counts. */
type Point = [number, number, number];

/** Flat sides between corners, which suits creased paper and card. */
function creased(...corners: readonly Point[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3));
  geometry.computeVertexNormals();
  return geometry;
}
const quad = (a: Point, b: Point, c: Point, d: Point): Point[] => [a, b, c, a, c, d];

/** A ball of crumpled paper. */
function crumpled(part: Part, size: number, detail: Detail, at: Point, colour: string): void {
  const ball = new IcosahedronGeometry(1, detail === 0 ? 1 : 0);
  const position = ball.getAttribute('position');
  const squash = new Map<string, number>();
  for (let index = 0; index < position.count; index++) {
    const point: Point = [position.getX(index), position.getY(index), position.getZ(index)];
    const key = point.map((value) => value.toFixed(3)).join();
    const out = squash.get(key) ?? 0.58 + random() * 0.55;
    squash.set(key, out);
    position.setXYZ(index, point[0] * out, Math.max(-0.72, point[1] * out), point[2] * out);
  }
  ball.computeVertexNormals();
  part.add('matte', ball, { at: [at[0], at[1] + size * 0.72, at[2]], size, colour });
}

/** A paper cup on its side, with its lid beside it and a straw. */
function cup(part: Part, detail: Detail): void {
  const sides = pick(detail, 12, 7, 4);
  const lie: Placing = { at: [-0.3, 0.043, 0.16], turn: [0, 0.7, Math.PI / 2 - 0.09] };
  const stripes = pick(detail, 12, 1, 1);
  for (let index = 0; index < stripes; index++) {
    part.add(
      'cloth',
      new CylinderGeometry(
        0.048,
        0.034,
        0.14,
        Math.round(sides / stripes),
        1,
        true,
        (index / stripes) * Math.PI * 2,
        (Math.PI * 2) / stripes,
      ),
      { ...lie, colour: index % 2 || detail > 0 ? '#e0503f' : PAINT.white },
    );
  }
  if (detail === 2) return;
  part.add('cloth', new CylinderGeometry(0.034, 0.034, 0.002, sides), {
    at: [-0.247, 0.038, 0.115],
    turn: lie.turn as Point,
    colour: PAINT.white,
  });
  part.add('gloss', new CylinderGeometry(0.046, 0.052, 0.012, sides), {
    at: [-0.46, 0.01, 0.34],
    turn: [0.05, 0, 0.04],
    colour: PAINT.white,
  });
  if (detail === 1) return;
  part.add(
    'gloss',
    tube(
      [
        [-0.24, 0.006, 0.33],
        [-0.13, 0.006, 0.36],
        [-0.08, 0.008, 0.33],
      ],
      0.005,
      2,
    ),
    { colour: PAINT.yellow },
  );
}

/** An empty sweet wrapper, with a twist at each end. */
function wrapper(part: Part, detail: Detail): void {
  const along = pick(detail, 8, 3, 1);
  const width = [0.05, 0.016, 0.045, 0.056, 0.058, 0.056, 0.045, 0.016, 0.05];
  part.add(
    'cloth',
    sheet(pick(detail, 4, 2, 1), along, (u, v) => {
      const half = detail === 0 ? (width[Math.round(v * along)] as number) : 0.045;
      const fold =
        detail === 2 ? 0 : Math.sin(u * 9 + v * 4) * 0.007 + Math.sin(v * Math.PI) * 0.014;
      return [(u - 0.5) * 2 * half, 0.012 + fold, (0.5 - v) * 0.24];
    }),
    {
      at: [0.34, 0, 0.3],
      turn: [0, 0.9, 0],
      colour:
        detail === 0 ? (_x, _y, z) => (z > 0.27 && z < 0.33 ? PAINT.yellow : '#7c3fa6') : '#7c3fa6',
    },
  );
}

/** A card tray with a few chips left in it. */
function tray(part: Part, detail: Detail): void {
  const place: Placing = { at: [0.2, 0, -0.26], turn: [0, 0.5, 0] };
  const [w, d, h, lean] = [0.075, 0.05, 0.045, 0.022];
  const base: Point[] = [
    [-w, 0.004, d],
    [w, 0.004, d],
    [w, 0.004, -d],
    [-w, 0.004, -d],
  ];
  const rim = base.map(([x, , z]): Point => [x + Math.sign(x) * lean, h, z + Math.sign(z) * lean]);
  const [a, b, c, e] = base as [Point, Point, Point, Point];
  const [ra, rb, rc, re] = rim as [Point, Point, Point, Point];
  part.add('cloth', creased(...quad(a, b, c, e)), { ...place, colour: '#f3e3bd' });
  part.add(
    'cloth',
    creased(
      ...quad(a, b, rb, ra),
      ...quad(b, c, rc, rb),
      ...quad(c, e, re, rc),
      ...quad(e, a, ra, re),
    ),
    { ...place, colour: '#d8483a' },
  );
  if (detail === 2) return;
  // Three in the tray, and more on the ground.
  const chips = [
    ...([
      [0.17, 0.02, -0.26, 0.2],
      [0.22, 0.022, -0.25, 1.1],
      [0.21, 0.032, -0.28, -0.6],
    ] as const),
    ...([
      [0.04, 0.008, -0.2, 0.7],
      [0.34, 0.008, -0.14, -0.4],
      [0.1, 0.008, -0.42, 1.7],
    ] as const),
  ];
  for (const [x, y, z, turn] of chips.slice(0, pick(detail, 6, 4, 0))) {
    part.box('matte', [0.075, 0.014, 0.014], {
      at: [x, y, z],
      turn: [0, turn, 0],
      colour: '#eebb4c',
      vary: 0.1,
    });
  }
}

function litter(detail: Detail): Part {
  const part = new Part();
  if (detail === 2) {
    part.add('matte', new CylinderGeometry(0, 0.075, 0.09, 4, 1, true), {
      at: [-0.12, 0.045, -0.3],
      colour: '#efe9da',
    });
  } else {
    crumpled(part, 0.072, detail, [-0.12, 0, -0.3], '#f3eee0');
    crumpled(part, 0.045, 1, [0.03, 0, 0.12], '#a9cfe0');
  }
  cup(part, detail);
  wrapper(part, detail);
  tray(part, detail);
  if (detail === 0) {
    // A flat scrap of newspaper with a turned-up corner.
    part.add(
      'cloth',
      sheet(3, 3, (u, v) => [
        (u - 0.5) * 0.2,
        0.007 + Math.max(0, u + v - 1.35) ** 2 * 0.16 + Math.sin(u * 5 + v * 3) * 0.003,
        (0.5 - v) * 0.15,
      ]),
      { at: [-0.46, 0, -0.12], turn: [0, 0.4, 0], colour: '#e9e3d2' },
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: litter(detail) }),
  shading: 0.3,
} satisfies ModelSource;
