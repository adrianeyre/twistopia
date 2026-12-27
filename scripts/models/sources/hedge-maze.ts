import { Color, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import {
  bent,
  blocks,
  chain,
  forecourt,
  ground,
  make,
  mottled,
  shape,
  speck,
  tapered,
  triangles,
} from '../kit/explore-rooms.ts';
import { archway, bar, bulb, lathe, railings, rounded, sheet, tube } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import type { Costume } from '../kit/figures.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { definitionFor } from '../kit/rooms.ts';
import { lettering } from '../kit/round.ts';
import { bump } from '../kit/scenery.ts';
import { ball, blend, egg, limb } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { frontRuns } from '../kit/station.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion } = definitionFor('hedge-maze', 'walk-through');
const HALF: Flat = [10.2, 10.2];
const WAYS = [-6, 6] as const;
const HIGH = motion.wall.height;
/** The middle of the hedge along the front. */
const FRONT = 7.35;
const EDGE = 9.45;
const STAND: Flat = [0, -1.05];
const DECK = 0.7;
const ROSE = '#d9455f';
const COPPER = '#5fae9c';
const CREAM = '#fbf3e0';
const TIMBER = '#8a5a36';

/** Full hedges are as thick and as tall as the definition says. Gnomes stand at the thin, low ones. */
const HEDGES = motion.walls.filter(({ thick, top }) => thick === undefined && top === undefined);
const NOOKS = motion.walls
  .filter(({ thick }) => thick === 0.3)
  .map(({ from }) => [from[0], from[1]] as const);

const leafy =
  (lift = 0) =>
  (x: number, y: number, z: number): Color => {
    const share = Math.min(1, Math.max(0, (y - lift) / HIGH));
    return new Color('#2f6b37')
      .lerp(new Color('#6fae4c'), 0.25 + share * 0.5)
      .multiplyScalar(0.92 + 0.2 * bump(x * 3.1, y * 3.4, z * 3.1));
  };
const topiary = (x: number, y: number, z: number): string =>
  `#${new Color('#3f7d3f')
    .lerp(new Color('#86c05a'), 0.5 + 0.5 * bump(x * 5, y * 5, z * 5))
    .getHexString()}`;
/** Clipped leaves: a smooth shape, with a surface like the top of a hedge. */
const clipped =
  (form: Form, rough = 0.018): Form =>
  (x, y, z) =>
    form(x, y, z) - rough * bump(x * 11, y * 11, z * 11);

function hedges(part: Part, detail: Detail): void {
  blocks(
    part,
    { wall: motion.wall, walls: HEDGES },
    {
      material: 'leaf',
      colour: leafy(),
      cell: pick(detail, 0.21, 0.42, 2.1),
      amount: pick(detail, 0.055, 0.05, 0),
      fine: 5.2,
    },
  );
  // Leaves and roses, all over the hedges.
  const total = HEDGES.reduce(
    (sum, { from, to }) => sum + Math.hypot(to[0] - from[0], to[1] - from[1]),
    0,
  );
  /** Spreads things evenly, on the top and on both sides. `out` is the way that the surface faces. */
  const spread = (
    count: number,
    share: number,
    put: (at: Point, out: Point, index: number) => void,
  ) => {
    for (let index = 0; index < count; index++) {
      let along = ((index + 0.5) / count) * total;
      for (const { from, to } of HEDGES) {
        const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
        if (along > long) {
          along -= long;
          continue;
        }
        const s = along / long;
        const [x, z] = [from[0] + (to[0] - from[0]) * s, from[1] + (to[1] - from[1]) * s];
        const isAcross = from[1] === to[1];
        if ((index * 0.618) % 1 < share) {
          const off = (((index * 0.7549) % 1) - 0.5) * 0.5;
          put([isAcross ? x : x + off, HIGH + 0.005, isAcross ? z + off : z], [0, 1, 0], index);
        } else {
          const side = index % 2 ? 1 : -1;
          const y = 0.2 + ((index * 0.5698) % 1) * 2.05;
          const off = side * (motion.wall.thick / 2 + 0.005);
          put(
            [isAcross ? x : x + off, y, isAcross ? z + off : z],
            isAcross ? [0, 0, side] : [side, 0, 0],
            index,
          );
        }
        break;
      }
    }
  };
  const leaves: Point[] = [];
  const size = pick(detail, 1, 1.7, 1);
  spread(pick(detail, 8000, 2400, 0), 0.24, ([x, y, z], out, index) => {
    const spin = index * 2.399;
    // Two ways along the surface, turned by a different amount for each leaf.
    const [ax, ay, az]: Point = out[1] ? [1, 0, 0] : [out[2], 0, -out[0]];
    const [bx, by, bz]: Point = out[1] ? [0, 0, -1] : [0, 1, 0];
    const [c, s] = [Math.cos(spin), Math.sin(spin)];
    const on = (along: number, side: number, lift: number): Point => {
      const [a, b] = [(along * c - side * s) * size, (along * s + side * c) * size];
      return [
        x + ax * a + bx * b + out[0] * lift,
        y + ay * a + by * b + out[1] * lift,
        z + az * a + bz * b + out[2] * lift,
      ];
    };
    const long = 0.1 + (index % 5) * 0.012;
    const [foot, left, tip, right] = [
      on(0, 0, 0.0),
      on(long * 0.5, 0.042, 0.045),
      on(long, 0, 0.075),
      on(long * 0.5, -0.042, 0.045),
    ];
    leaves.push(foot, right, tip, foot, tip, left);
  });
  if (leaves.length > 0)
    part.add('leaf', triangles(leaves), {
      colour: (x, y, z) =>
        leafy()(x, y, z).multiplyScalar(1.12 + 0.3 * bump(x * 9.7, y * 9.1, z * 9.7)),
    });
  spread(pick(detail, 170, 100, 0), 0.1, ([x, y, z], [ox, oy, oz], index) => {
    const wide = 0.085 + (index % 3) * 0.012;
    const flat = (r: number): Point => [ox ? r * 0.45 : r, oy ? r * 0.45 : r, oz ? r * 0.45 : r];
    part.add('cloth', new SphereGeometry(1, 8, 6), {
      at: [x + ox * 0.05, y + oy * 0.05, z + oz * 0.05],
      size: flat(wide),
      colour: [ROSE, '#f7a8b8', CREAM, '#e88a4a'][(index * 7) % 4] as string,
      vary: 0.08,
    });
    if (detail === 0)
      part.add('cloth', new SphereGeometry(1, 6, 4), {
        at: [x + ox * 0.08, y + oy * 0.08, z + oz * 0.08],
        size: flat(wide * 0.5),
        colour: '#ffd45e',
      });
  });
  // Little lamps where the hedges end or turn, so that nobody is lost in the dark.
  const corners = new Map<string, Flat>();
  for (const { from, to } of HEDGES)
    for (const [x, z] of [from, to]) corners.set(`${x.toFixed(1)} ${z.toFixed(1)}`, [x, z]);
  [...corners.values()].forEach(([x, z], index) => {
    if (index % 2 && Math.abs(x) < 9 && detail > 0) return;
    if (index % 3 === 0) {
      // A clipped ball, or a clipped cone.
      part.add('leaf', new SphereGeometry(0.34, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
        at: [x, HIGH + 0.26, z],
        colour: leafy(1),
      });
      return;
    }
    if (index % 3 === 1) {
      part.add('leaf', new ConeGeometry(0.32, 0.8, pick(detail, 12, 8, 5), pick(detail, 4, 2, 1)), {
        at: [x, HIGH + 0.38, z],
        colour: leafy(1),
      });
      return;
    }
    bar(part, 'metal', [x, HIGH - 0.1, z], [x, HIGH + 0.4, z], 0.03, '#3a3f45', 2);
    part.add('bulb', new SphereGeometry(0.13, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
      at: [x, HIGH + 0.5, z],
      colour: '#ffe2a0',
    });
    part.add('metal', new ConeGeometry(0.17, 0.12, 8), {
      at: [x, HIGH + 0.67, z],
      colour: '#3a3f45',
    });
  });
}

/** A dragon of clipped yew, whose coils rise out of the hedge along the back. */
function dragon(part: Part, detail: Detail): void {
  const z = -EDGE;
  const cell = 0.115;
  const hoop = (x: number, rise: number, half: number, thick: number) =>
    shape(
      part,
      'leaf',
      clipped(
        chain(
          Array.from({ length: 7 }, (_, step): Point => {
            const a = (step / 6) * Math.PI;
            return [x - Math.cos(a) * half, HIGH - 0.3 + Math.sin(a) * rise, z];
          }),
          thick,
          thick * 0.92,
          0.1,
        ),
        0.03,
      ),
      [x - half - 0.6, HIGH - 0.2, z - 0.6],
      [x + half + 0.6, HIGH + rise + 0.5, z + 0.6],
      cell,
      detail,
      topiary,
    );
  hoop(-2.6, 1.7, 1.15, 0.4);
  hoop(1.1, 1.35, 0.95, 0.34);
  hoop(4.2, 1.0, 0.75, 0.27);
  // A tail with a leaf-shaped end, then the neck and the head, which looks over the maze.
  shape(
    part,
    'leaf',
    clipped(
      blend(
        0.1,
        chain(
          [
            [6.7, HIGH - 0.2, z],
            [6.9, HIGH + 0.5, z],
            [7.3, HIGH + 1.0, z],
            [7.9, HIGH + 1.2, z],
          ],
          0.22,
          0.09,
        ),
        egg([8.2, HIGH + 1.3, z], [0.36, 0.26, 0.1]),
      ),
      0.02,
    ),
    [6.3, HIGH - 0.1, z - 0.4],
    [8.8, HIGH + 1.8, z + 0.4],
    cell,
    detail,
    topiary,
  );
  const [hx, hy, hz] = [-6.15, HIGH + 2.75, z + 1.0];
  shape(
    part,
    'leaf',
    clipped(
      blend(
        0.14,
        chain(
          [
            [-6.9, HIGH - 0.3, z],
            [-7.25, HIGH + 0.8, z + 0.05],
            [-7.1, HIGH + 1.8, z + 0.2],
            [-6.6, HIGH + 2.55, z + 0.55],
          ],
          0.46,
          0.33,
          0.12,
        ),
        egg([hx - 0.15, hy, hz - 0.2], [0.46, 0.4, 0.5]),
        egg([hx + 0.25, hy - 0.1, hz + 0.4], [0.3, 0.23, 0.42]),
        egg([hx + 0.2, hy - 0.4, hz + 0.3], [0.24, 0.12, 0.36]),
        ball([hx + 0.12, hy + 0.12, hz + 0.72], 0.1),
        ball([hx + 0.46, hy + 0.12, hz + 0.68], 0.1),
        limb([hx - 0.4, hy + 0.3, hz - 0.3], [hx - 0.62, hy + 0.85, hz - 0.65], 0.12, 0.05),
        limb([hx + 0.08, hy + 0.32, hz - 0.35], [hx + 0.02, hy + 0.88, hz - 0.75], 0.12, 0.05),
      ),
      0.022,
    ),
    [-8.0, HIGH - 0.1, z - 0.6],
    [-5.3, HIGH + 3.9, z + 2.1],
    pick(detail, 0.085, 0.1, 0.13),
    detail,
    topiary,
  );
  for (const [x, dz] of [
    [hx - 0.36, 0.16],
    [hx + 0.3, 0.06],
  ] as const) {
    part.add('gloss', new SphereGeometry(0.12, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
      at: [x, hy + 0.27, hz + dz],
      colour: '#ffd45e',
    });
    part.add('gloss', new SphereGeometry(0.06, 8, 6), {
      at: [x + 0.04, hy + 0.29, hz + dz + 0.09],
      colour: '#22252b',
    });
  }
  // A row of clipped points along its back.
  const spine = (points: readonly Point[]) => {
    for (const [index, at] of points.entries())
      part.add('leaf', new ConeGeometry(0.13, 0.34, 5), {
        at,
        turn: [0, index, 0],
        colour: '#a8d65c',
      });
  };
  if (detail === 2) return;
  const crest = (x: number, rise: number, half: number, thick: number) =>
    spine(
      Array.from({ length: 5 }, (_, step): Point => {
        const a = ((step + 1) / 6) * Math.PI;
        return [
          x - Math.cos(a) * (half + thick * 0.95),
          HIGH - 0.3 + Math.sin(a) * (rise + thick) + 0.12,
          z,
        ];
      }),
    );
  crest(-2.6, 1.7, 1.15, 0.4);
  crest(1.1, 1.35, 0.95, 0.34);
  crest(4.2, 1.0, 0.75, 0.27);
}

/** An elephant clipped out of box, with a flower behind its ear. It stands on a mound in front. */
function elephant(part: Part, detail: Detail): void {
  const own = new Part();
  shape(
    own,
    'leaf',
    clipped(
      blend(
        0.13,
        egg([-0.35, 1.3, 0], [0.88, 0.66, 0.6]),
        egg([0.72, 1.62, 0], [0.46, 0.46, 0.42]),
        limb([-0.85, 0.95, 0.32], [-0.85, 0.05, 0.32], 0.24, 0.23),
        limb([-0.85, 0.95, -0.32], [-0.85, 0.05, -0.32], 0.24, 0.23),
        limb([0.2, 0.95, 0.32], [0.2, 0.05, 0.32], 0.24, 0.23),
        limb([0.2, 0.95, -0.32], [0.2, 0.05, -0.32], 0.24, 0.23),
        chain(
          [
            [1.05, 1.5, 0],
            [1.42, 1.25, 0],
            [1.62, 1.35, 0],
            [1.72, 1.75, 0],
            [1.6, 2.15, 0],
          ],
          0.19,
          0.1,
          0.06,
        ),
        egg([0.52, 1.66, 0.52], [0.34, 0.48, 0.1]),
        egg([0.52, 1.66, -0.52], [0.34, 0.48, 0.1]),
        limb([-1.2, 1.5, 0], [-1.42, 0.95, 0.05], 0.06, 0.05),
      ),
    ),
    [-1.65, 0, -0.85],
    [2.0, 2.45, 0.85],
    0.07,
    detail,
    topiary,
  );
  for (const side of [-1, 1]) {
    own.add('gloss', new SphereGeometry(0.06, 10, 7), {
      at: [1.02, 1.78, side * 0.33],
      colour: '#22252b',
    });
    own.add(
      'gloss',
      tapered(
        [
          [1.0, 1.42, side * 0.24],
          [1.3, 1.28, side * 0.32],
          [1.52, 1.4, side * 0.34],
        ],
        0.06,
        0.02,
        detail,
      ),
      { colour: CREAM },
    );
  }
  if (detail < 2)
    for (let petal = 0; petal < 6; petal++)
      own.add('cloth', new SphereGeometry(0.1, 8, 6), {
        at: [0.72 + Math.sin(petal * 1.05) * 0.14, 2.06 + Math.cos(petal * 1.05) * 0.14, 0.4],
        size: [1, 1, 0.4],
        colour: ROSE,
      });
  own.add('cloth', new SphereGeometry(0.075, 8, 6), { at: [0.72, 2.06, 0.44], colour: '#ffd45e' });
  part.join(own, { at: [-0.1, 0.3, 8.95], turn: [0, -0.25, 0], size: 0.98 });
  part.add(
    'leaf',
    new SphereGeometry(
      1,
      pick(detail, 28, 16, 9),
      pick(detail, 8, 5, 3),
      0,
      Math.PI * 2,
      0,
      Math.PI / 2,
    ),
    {
      at: [0, 0.06, 8.95],
      size: [2.3, 0.32, 0.98],
      colour: '#7dad52',
    },
  );
  for (let index = 0; index < pick(detail, 46, 24, 0); index++) {
    const a = (index / pick(detail, 46, 24, 1)) * Math.PI * 2;
    part.add('cloth', new SphereGeometry(0.085, 7, 5), {
      at: [Math.sin(a) * 2.22, 0.16, 8.95 + Math.cos(a) * 0.93],
      colour: [ROSE, CREAM, '#ffd45e', '#9d8bff'][index % 4] as string,
    });
  }
}

/** A peacock and a rabbit, who sit on the hedge at the front. */
function perched(part: Part, detail: Detail): void {
  const base = HIGH - 0.05;
  const peacock = new Part();
  shape(
    peacock,
    'leaf',
    clipped(
      blend(
        0.09,
        egg([0, 0.42, 0], [0.26, 0.32, 0.38]),
        chain(
          [
            [0, 0.6, 0.2],
            [0, 0.95, 0.36],
            [0, 1.2, 0.34],
          ],
          0.15,
          0.09,
        ),
        ball([0, 1.26, 0.38], 0.13),
      ),
      0.014,
    ),
    [-0.4, 0, -0.55],
    [0.4, 1.5, 0.65],
    0.06,
    detail,
    topiary,
  );
  peacock.add('gold', new ConeGeometry(0.04, 0.16, 7), {
    at: [0, 1.24, 0.56],
    turn: [Math.PI / 2, 0, 0],
    colour: '#e2a93b',
  });
  const feathers = pick(detail, 11, 9, 5);
  for (let feather = 0; feather < feathers; feather++) {
    const a = (feather / (feathers - 1) - 0.5) * 2.7;
    const own = new Part();
    own.add(
      'leaf',
      lathe(
        [
          [0.05, 0],
          [0.09, 0.6],
          [0.2, 1.15],
          [0.17, 1.4],
          [0, 1.55],
        ],
        pick(detail, 9, 7, 4),
      ),
      {
        size: [1, 1, 0.35],
        colour: feather % 2 ? '#5d9c48' : '#7dbb55',
      },
    );
    own.add('cloth', new SphereGeometry(0.13, 9, 6), {
      at: [0, 1.2, 0.05],
      size: [1, 1.15, 0.4],
      colour: feather % 2 ? '#9d8bff' : ROSE,
    });
    own.add('cloth', new SphereGeometry(0.06, 8, 5), {
      at: [0, 1.2, 0.1],
      size: [1, 1, 0.5],
      colour: '#ffd45e',
    });
    peacock.join(own, {
      at: [Math.sin(a) * 0.12, 0.45 + Math.cos(a) * 0.1, -0.22 - Math.abs(a) * 0.02],
      turn: [0, 0, -a],
    });
  }
  part.join(peacock, { at: [-3.3, base, FRONT], size: 1.1 });
  const rabbit = new Part();
  shape(
    rabbit,
    'leaf',
    clipped(
      blend(
        0.08,
        egg([0, 0.45, 0], [0.34, 0.45, 0.36]),
        ball([0, 1.05, 0.08], 0.27),
        egg([0, 0.97, 0.3], [0.13, 0.1, 0.1]),
        egg([-0.12, 1.55, 0], [0.085, 0.34, 0.06]),
        egg([0.13, 1.55, 0], [0.085, 0.34, 0.06]),
        egg([-0.22, 0.12, 0.28], [0.13, 0.12, 0.25]),
        egg([0.22, 0.12, 0.28], [0.13, 0.12, 0.25]),
        limb([-0.22, 0.65, 0.2], [-0.08, 0.6, 0.42], 0.09, 0.07),
        limb([0.22, 0.65, 0.2], [0.08, 0.6, 0.42], 0.09, 0.07),
        ball([0, 0.35, -0.38], 0.14),
      ),
      0.014,
    ),
    [-0.5, 0, -0.6],
    [0.5, 2.0, 0.65],
    0.06,
    detail,
    topiary,
  );
  for (const side of [-1, 1])
    rabbit.add('gloss', new SphereGeometry(0.045, 9, 6), {
      at: [side * 0.12, 1.12, 0.31],
      colour: '#22252b',
    });
  // The carrot is made of marigolds.
  rabbit.add('cloth', new ConeGeometry(0.09, 0.42, pick(detail, 10, 7, 5)), {
    at: [0, 0.6, 0.52],
    turn: [Math.PI, 0, 0.5],
    colour: '#f2913b',
  });
  part.join(rabbit, { at: [3.3, base, FRONT], size: 1.1 });
}

/** The bandstand in the middle, with a copper dome. It is the one place with a view. */
function bandstand(part: Part, detail: Detail): void {
  const [cx, cz] = STAND;
  part.box(
    'wood',
    [3.2, DECK - 0.02, 2.7],
    { at: [cx, (DECK - 0.02) / 2, cz], colour: '#c9b79a' },
    0.8,
  );
  const boards = pick(detail, 12, 7, 2);
  for (let board = 0; board < boards; board++)
    part.box(
      'wood',
      [3.2, 0.03, 2.7 / boards - 0.015],
      {
        at: [cx, DECK - 0.012, cz - 1.35 + ((board + 0.5) * 2.7) / boards],
        colour: '#b98a56',
        vary: 0.1,
      },
      0.9,
    );
  for (const side of [-1, 1]) {
    // A ramp on each side.
    part.add(
      'wood',
      sheet(pick(detail, 6, 3, 1), pick(detail, 9, 5, 1), (u, v): Point => {
        const out = 1.6 + (side > 0 ? u : 1 - u) * 1.4;
        return [
          cx + side * out,
          0.105 + (DECK - 0.1) * (1 - (out - 1.6) / 1.4),
          cz + (0.5 - v) * 2.7,
        ];
      }),
      { colour: '#b98a56' },
    );
    for (const z of [-1, 1])
      part.add(
        'wood',
        sheet(4, 1, (u, v): Point => {
          const out = 1.6 + (side * z > 0 ? u : 1 - u) * 1.4;
          const high = 0.105 + (DECK - 0.1) * (1 - (out - 1.6) / 1.4);
          return [cx + side * out, high * v, cz + z * 1.35];
        }),
        { colour: '#a08a6a' },
      );
    for (let slat = 0; slat < pick(detail, 5, 3, 0); slat++) {
      const out = 1.75 + slat * pick(detail, 0.26, 0.45, 1);
      part.box('wood', [0.05, 0.03, 2.6], {
        at: [cx + side * out, 0.115 + (DECK - 0.1) * (1 - (out - 1.6) / 1.4), cz],
        colour: TIMBER,
      });
    }
    // Railings along the front and the back.
    const z = cz + side * 1.35;
    for (const y of [1.0, 0.18])
      bar(part, 'gloss', [cx - 1.55, DECK + y, z], [cx + 1.55, DECK + y, z], 0.035, CREAM, detail);
    const posts = pick(detail, 15, 9, 0);
    for (let post = 1; post < posts; post++) {
      const x = cx - 1.55 + (post * 3.1) / posts;
      bar(part, 'gloss', [x, DECK + 0.18, z], [x, DECK + 1.0, z], 0.018, CREAM, 2);
    }
  }
  const corners: readonly Flat[] = [
    [cx - 1.55, cz - 1.35],
    [cx + 1.55, cz - 1.35],
    [cx - 1.55, cz + 1.35],
    [cx + 1.55, cz + 1.35],
  ];
  for (const [x, z] of corners)
    part.add(
      'gloss',
      lathe(
        [
          [0.11, 0],
          [0.11, 0.2],
          [0.07, 0.3],
          [0.06, 2.3],
          [0.1, 2.4],
          [0.13, 2.55],
        ],
        pick(detail, 14, 9, 5),
      ),
      {
        at: [x, DECK, z],
        colour: CREAM,
      },
    );
  // Eight sides of copper, with ribs and a band of lamps.
  const sides = 8;
  const profile: readonly Flat[] = [
    [2.15, 0],
    [2.05, 0.35],
    [1.7, 0.85],
    [1.15, 1.25],
    [0.5, 1.5],
    [0.28, 1.75],
  ];
  const top = DECK + 2.62;
  const dome = new Part();
  dome.add('gloss', lathe(profile, sides), { colour: COPPER });
  dome.add(
    'gloss',
    lathe(
      [
        [0, 0.02],
        [2.15, 0],
      ].reverse() as Flat[],
      sides,
    ),
    { turn: [Math.PI, 0, 0], colour: '#f1e4c8' },
  );
  part.join(dome, { at: [cx, top, cz], turn: [0, Math.PI / 8, 0], size: [1.05, 1, 0.95] });
  part.add(
    'gloss',
    lathe(
      [
        [2.18, 0],
        [2.18, 0.14],
        [2.05, 0.16],
      ],
      sides,
    ),
    {
      at: [cx, top - 0.1, cz],
      turn: [0, Math.PI / 8, 0],
      size: [1.05, 1, 0.95],
      colour: CREAM,
    },
  );
  const lamps = pick(detail, 24, 16, 8);
  for (let lamp = 0; lamp < lamps; lamp++) {
    const a = ((lamp + 0.5) / lamps) * Math.PI * 2;
    // The rim has eight straight sides, so the lamps follow them.
    const near = (a + Math.PI / 8) % (Math.PI / 4);
    const r = (2.2 * Math.cos(Math.PI / 8)) / Math.cos(near - Math.PI / 8);
    bulb(
      part,
      [cx + Math.sin(a) * r * 1.05, top - 0.02, cz + Math.cos(a) * r * 0.95],
      0.07,
      detail,
    );
  }
  part.add('bulb', new SphereGeometry(0.2, pick(detail, 16, 10, 6), pick(detail, 10, 7, 4)), {
    at: [cx, top - 0.35, cz],
    colour: '#ffe9b0',
  });
  bar(part, 'metal', [cx, top - 0.2, cz], [cx, top + 0.05, cz], 0.02, '#3a3f45', 1);
  bar(part, 'metal', [cx, top + 1.7, cz], [cx, 6.1, cz], 0.035, '#3a3f45', 1);
  part.add('gold', new SphereGeometry(0.16, pick(detail, 14, 9, 6), pick(detail, 10, 7, 4)), {
    at: [cx, top + 1.85, cz],
    colour: '#e2a93b',
  });
}

const GNOME: Costume = {
  skin: '#e8b48c',
  coat: '#3f6fb0',
  trim: '#e2a93b',
  legs: '#6b4a30',
  boots: '#3a2718',
  hair: '#f4f1ea',
  beard: true,
};
/** A garden gnome with a tall hat. One of them waves, and one of them holds a lantern. */
function gnome(part: Part, detail: Detail, isWaving: boolean): void {
  const own = new Part();
  character(
    own,
    { ...GNOME, coat: isWaving ? '#3f8f5a' : GNOME.coat },
    isWaving
      ? [
          [-0.3, 0.95, 0.22],
          [0.42, 1.85, 0.12],
        ]
      : [
          [-0.3, 0.95, 0.22],
          [0.32, 1.15, 0.36],
        ],
    detail === 0 ? 1 : detail,
  );
  own.add(
    'cloth',
    lathe(
      [
        [0.25, 0],
        [0.22, 0.1],
        [0.13, 0.42],
        [0.05, 0.72],
        [0, 0.8],
      ],
      pick(detail, 16, 10, 6),
    ),
    {
      at: [0, 1.68, 0],
      turn: [-0.1, 0, 0],
      colour: '#c8323c',
    },
  );
  own.add('skin', new SphereGeometry(0.055, 9, 7), { at: [0, 1.58, 0.17], colour: '#dd9470' });
  if (!isWaving) {
    own.add('bulb', new CylinderGeometry(0.07, 0.07, 0.16, 8), {
      at: [0.32, 0.95, 0.38],
      colour: '#ffe2a0',
    });
    own.add('metal', new ConeGeometry(0.1, 0.08, 8), { at: [0.32, 1.07, 0.38], colour: '#3a3f45' });
    own.add('metal', new CylinderGeometry(0.09, 0.09, 0.03, 8), {
      at: [0.32, 0.86, 0.38],
      colour: '#3a3f45',
    });
  }
  part.join(own, { size: [0.62, 0.52, 0.62] });
}

function sign(part: Part, detail: Detail): void {
  // An iron arch over the front hedge, with the name between two rows of lamps.
  const z = FRONT + 0.32;
  for (const x of [-2.25, 2.25]) {
    bar(part, 'metal', [x, 0, z], [x, 3.7, z], 0.07, '#2f4a3a', detail === 0 ? 1 : 2);
    part.add('gold', new SphereGeometry(0.13, 10, 7), { at: [x, 3.78, z], colour: '#e2a93b' });
  }
  part.add('gloss', rounded([4.3, 0.85, 0.14], 0.06, detail), {
    at: [0, 3.2, z],
    colour: '#22543a',
  });
  for (const y of [2.76, 3.64])
    part.box('gold', [4.4, 0.06, 0.2], { at: [0, y, z], colour: '#e2a93b' });
  lettering(
    part,
    'HEDGE MAZE',
    { at: [0, 3.2, z + 0.11], height: 0.5, colour: '#fff0c8', material: 'bulb' },
    detail,
  );
  part.add(
    'metal',
    tube(
      Array.from({ length: 9 }, (_, step): Point => [
        -2.25 + (step / 8) * 4.5,
        3.75 + Math.sin((step / 8) * Math.PI) * 0.75,
        z,
      ]),
      0.045,
      detail,
    ),
    { colour: '#2f4a3a' },
  );
  const lamps = pick(detail, 13, 9, 5);
  for (let lamp = 0; lamp < lamps; lamp++) {
    const s = (lamp + 0.5) / lamps;
    bulb(part, [-2.25 + s * 4.5, 3.83 + Math.sin(s * Math.PI) * 0.75, z], 0.075, detail);
  }
}

/** An arch of leaves and roses over each way in. Its feet are the ends of the hedge. */
function arches(part: Part, detail: Detail): void {
  for (const x of WAYS) {
    const arch = new Part();
    arch.add(
      'leaf',
      new TorusGeometry(1.4, 0.3, pick(detail, 12, 8, 5), pick(detail, 26, 14, 7), Math.PI),
      {
        size: [1, 0.85, 0.95],
        colour: leafy(-1),
      },
    );
    if (detail < 2)
      bent(arch, (px, py, pz) => [
        px + 0.05 * bump(px * 6, py * 6, pz * 6),
        py + 0.05 * bump(py * 6, pz * 6, px * 6 + 2),
        pz + 0.05 * bump(pz * 6, px * 6, py * 6 + 4),
      ]);
    part.join(arch, { at: [x, HIGH - 0.1, FRONT] });
    for (let rose = 0; rose < pick(detail, 26, 16, 0); rose++) {
      const a = ((rose + 0.5) / pick(detail, 26, 16, 1)) * Math.PI;
      const r = 1.4 + 0.2 * Math.sin(rose * 2.4);
      part.add('cloth', new SphereGeometry(0.09, 8, 6), {
        at: [
          x + Math.cos(a) * r,
          HIGH - 0.1 + Math.sin(a) * r * 0.85,
          FRONT + (rose % 4 === 3 ? -0.28 : 0.27),
        ],
        colour: [ROSE, '#f7a8b8', CREAM][rose % 3] as string,
      });
    }
  }
}

function garden(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.55, 1.1, 5);
  ground(part, [-EDGE, -EDGE], [EDGE, FRONT], 0.1, mottled('#d9c39a', '#c4aa7e', 1.7), cell);
  // Lawn all round, under the hedges on the outside.
  part.box(
    'leaf',
    [HALF[0] * 2, 0.08, HALF[1] + FRONT],
    { at: [0, 0.04, (FRONT - HALF[1]) / 2], colour: '#7dad52' },
    2,
  );
  forecourt(part, HALF, FRONT, WAYS, '#d2bd96', '#b8956a', detail);
  hedges(part, detail);
  arches(part, detail);
  bandstand(part, detail);
  dragon(part, detail);
  elephant(part, detail);
  perched(part, detail);
  sign(part, detail);
  // Every find has a ring of toadstools. Some of the gnomes move, so they are other parts.
  NOOKS.forEach(([x, z], nook) => {
    if (detail === 2) return;
    for (let cap = 0; cap < 4; cap++) {
      const a = nook + cap * 1.4;
      const at: Point = [x + Math.sin(a) * 0.27, 0.1, z + Math.cos(a) * 0.27];
      const size = 0.7 + (cap % 3) * 0.2;
      part.add(
        'matte',
        lathe(
          [
            [0.045, 0],
            [0.035, 0.14],
            [0.03, 0.18],
          ],
          7,
        ),
        { at, size, colour: '#fdf6e4' },
      );
      part.add(
        'gloss',
        lathe(
          [
            [0, 0.16],
            [0.11, 0.155],
            [0.09, 0.22],
            [0, 0.26],
          ],
          pick(detail, 12, 8, 5),
        ),
        { at, size, colour: cap % 2 ? ROSE : '#e2913b' },
      );
    }
    if (nook % 3 !== 2) return;
    // A stone birdbath, for the blind alleys without a gnome that moves.
    part.add(
      'matte',
      lathe(
        [
          [0.17, 0],
          [0.16, 0.08],
          [0.07, 0.18],
          [0.06, 0.62],
          [0.14, 0.72],
          [0.3, 0.84],
          [0.31, 0.9],
          [0.26, 0.88],
          [0, 0.8],
        ],
        pick(detail, 20, 12, 7),
      ),
      {
        at: [x, 0.1, z],
        colour: '#c9c2b4',
      },
    );
    part.add('water', new CylinderGeometry(0.25, 0.25, 0.02, pick(detail, 18, 10, 6)), {
      at: [x, 0.965, z],
      colour: '#8fd0e0',
    });
  });
  for (const [x, z] of [
    [-8.6, 9.1],
    [8.6, 9.1],
    [-3.4, 9.0],
    [3.4, 9.0],
  ] as const) {
    part.add(
      'matte',
      lathe(
        [
          [0.3, 0],
          [0.34, 0.08],
          [0.26, 0.16],
          [0.4, 0.5],
          [0.44, 0.56],
          [0.36, 0.56],
        ],
        pick(detail, 18, 11, 6),
      ),
      { at: [x, 0.08, z], colour: '#c97452' },
    );
    part.add('leaf', new SphereGeometry(0.42, pick(detail, 14, 9, 6), pick(detail, 10, 7, 4)), {
      at: [x, 0.95, z],
      colour: leafy(-1),
    });
    part.add('leaf', new SphereGeometry(0.28, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
      at: [x, 1.55, z],
      colour: leafy(-1),
    });
  }
  const runs: Flat[][] = [
    ...frontRuns(HALF[0], HALF[1], WAYS, 0.95),
    [HALF, [HALF[0], FRONT + 0.4]],
    [
      [-HALF[0], HALF[1]],
      [-HALF[0], FRONT + 0.4],
    ],
  ];
  railings(
    part,
    runs.map((run) => run.map(([x, z]): Point => [x, 0, z])),
    detail,
  );
  WAYS.forEach((x, index) => archway(part, [x, 0, HALF[1]], index === 0, detail));
  return part;
}

function build(detail: Detail): Parts {
  const wings = (part: Part, at: Point, size: number, colour: string, turn: number) => {
    const own = new Part();
    for (const side of [-1, 1]) {
      own.add('cloth', new SphereGeometry(0.12, 8, 5), {
        at: [side * 0.1, 0.05, 0.05],
        turn: [0, 0, side * 0.55],
        size: [1, 0.12, 0.85],
        colour,
      });
      own.add('cloth', new SphereGeometry(0.085, 8, 5), {
        at: [side * 0.08, 0.04, -0.1],
        turn: [0, 0, side * 0.55],
        size: [1, 0.12, 0.85],
        colour: CREAM,
      });
    }
    bar(own, 'gloss', [0, 0, -0.12], [0, 0, 0.14], 0.018, '#2a2220', 2);
    part.join(own, { at, turn: [0, turn, 0], size });
  };
  return {
    static: garden(detail),
    vane: make((part) => {
      // A golden key on a pole points the way, but never for long.
      part.add(
        'gold',
        new TorusGeometry(0.26, 0.07, pick(detail, 9, 6, 4), pick(detail, 26, 16, 9)),
        { at: [-0.62, 0.3, 0], colour: '#f0b83c' },
      );
      bar(part, 'gold', [-0.36, 0.3, 0], [0.85, 0.3, 0], 0.06, '#f0b83c', detail === 0 ? 1 : 2);
      for (const [x, long] of [
        [0.55, 0.3],
        [0.78, 0.38],
      ] as const)
        part.box('gold', [0.12, long, 0.07], { at: [x, 0.3 - long / 2, 0], colour: '#f0b83c' });
      bar(part, 'gold', [0, 0, 0], [0, 0.3, 0], 0.045, '#e2a93b', 1);
    }),
    bird:
      detail === 2
        ? speck()
        : make((part) => {
            // Two bluebirds circle the bandstand.
            for (const [turn, colour] of [
              [0, '#4f86d6'],
              [2.6, '#6aa6e8'],
            ] as const) {
              const own = new Part();
              own.add('gloss', new SphereGeometry(0.13, 12, 8), { size: [0.8, 0.8, 1.6], colour });
              own.add('gloss', new SphereGeometry(0.09, 10, 7), { at: [0, 0.07, -0.2], colour });
              own.add('gold', new ConeGeometry(0.03, 0.09, 6), {
                at: [0, 0.06, -0.31],
                turn: [-Math.PI / 2, 0, 0],
                colour: '#e2a93b',
              });
              for (const side of [-1, 1])
                own.add('gloss', new SphereGeometry(0.2, 10, 6), {
                  at: [side * 0.24, 0.07, 0],
                  turn: [0, 0, side * 0.3],
                  size: [1.2, 0.1, 0.55],
                  colour,
                });
              own.add('gloss', new SphereGeometry(0.12, 8, 5), {
                at: [0, 0.02, 0.27],
                size: [0.7, 0.12, 1.2],
                colour: CREAM,
              });
              const arm = new Part().join(own, { at: [3.1, turn * 0.15, 0], turn: [0, 0, -0.2] });
              part.join(arm, { turn: [0, turn, 0] });
            }
          }),
    butterfly:
      detail === 2
        ? speck()
        : make((part) => {
            wings(part, [1.0, 0, 0], 1, '#f2913b', Math.PI);
            wings(part, [-0.7, 0.3, 0.5], 0.8, '#9d8bff', 0.5);
          }),
    gnome: detail === 2 ? speck() : make((part) => gnome(part, detail, false)),
    'gnome-waving': detail === 2 ? speck() : make((part) => gnome(part, detail, true)),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
