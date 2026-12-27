import { CylinderGeometry, SphereGeometry } from 'three';
import { bar, lantern, rounded, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { making, scattered } from '../kit/shows.ts';
import type { Point } from '../kit/shows.ts';
import { EARTH, IRON, OAK, cartWheel, heap } from '../kit/zones.ts';

/** Built along Z, with its goods on the +X side, and then turned to lie along X. */

const DARK = '#6f4826';
const BED = 0.86;
const [HALF, LONG] = [0.62, 1.5];

type Goods = (part: Part, at: Point, index: number, detail: Detail) => void;

const ball =
  (radius: number, colours: readonly string[], squash = 0.92): Goods =>
  (part, at, index, detail) =>
    part.add('gloss', new SphereGeometry(radius, pick(detail, 12, 7, 4), pick(detail, 8, 5, 3)), {
      at,
      size: [1, squash, 1],
      colour: colours[index % colours.length] as string,
      vary: 0.06,
    });

const cabbage: Goods = (part, at, index, detail) =>
  part.add(
    'leaf',
    clump([0.105, 0.09, 0.105], pick(detail, 12, 8, 5), pick(detail, 8, 6, 4), 0.14),
    {
      at,
      turn: [index, index * 2, 0],
      colour: index % 2 ? '#8fbf52' : '#a9cf6c',
    },
  );

const carrot: Goods = (part, at, index, detail) => {
  const lean = (index % 3) * 0.12 - 0.12;
  part.add('gloss', new CylinderGeometry(0.036, 0.008, 0.26, pick(detail, 9, 6, 4)), {
    at,
    turn: [Math.PI / 2, 0, lean],
    colour: '#ef7d23',
  });
  part.add('leaf', clump([0.035, 0.035, 0.07], 7, 5, 0.3), {
    at: [at[0], at[1], at[2] + 0.17],
    colour: '#4f8f3a',
  });
};

const loaf: Goods = (part, at, index, detail) => {
  part.add(
    'matte',
    clump([0.085, 0.065, 0.13], pick(detail, 12, 7, 5), pick(detail, 8, 5, 4), 0.05),
    {
      at,
      turn: [0, index * 0.2, 0],
      colour: index % 2 ? '#c98a43' : '#b97834',
    },
  );
};

/** A shallow box full of things to buy, tipped a little towards the people who look at it. */
const crate = (
  goods: Goods,
  [across, along]: readonly [number, number],
  fill: string,
  detail: Detail,
): Part =>
  making((part) => {
    const [deep, wide] = [0.5, 0.6];
    part.box('wood', [deep, 0.03, wide], { at: [0, 0.015, 0], colour: DARK });
    for (const side of [-1, 1]) {
      part.box('wood', [0.025, 0.17, wide], {
        at: [(side * deep) / 2, 0.085, 0],
        colour: '#b98a55',
        vary: 0.08,
      });
      part.box('wood', [deep, 0.17, 0.025], {
        at: [0, 0.085, (side * wide) / 2],
        colour: '#a87a48',
        vary: 0.08,
      });
    }
    if (detail === 2)
      return void part.box('matte', [deep - 0.04, 0.1, wide - 0.04], {
        at: [0, 0.13, 0],
        colour: fill,
      });
    for (let index = 0; index < across * along; index++) {
      const [row, column] = [index % across, Math.floor(index / across)];
      goods(
        part,
        [
          ((row + 0.5) / across - 0.5) * (deep - 0.06),
          0.15 + scattered(index) * 0.03,
          ((column + 0.5) / along - 0.5) * (wide - 0.06),
        ],
        index,
        detail,
      );
    }
  });

/** Striped cloth over a ridge, with a scalloped edge on both sides. */
function awning(part: Part, detail: Detail): void {
  const [ridge, eave, reach, long] = [2.72, 2.24, 1.02, 1.72];
  const stripes = 9;
  for (let stripe = 0; stripe < stripes; stripe++) {
    const [from, to] = [stripe, stripe + 1].map((index) => (index / stripes) * 2 * long - long) as [
      number,
      number,
    ];
    const colour = stripe % 2 ? '#f6ecd2' : '#b3242a';
    for (const side of [-1, 1]) {
      part.add(
        'cloth',
        sheet(
          pick(detail, 5, 2, 1),
          pick(detail, 8, 4, 2),
          (u, v): Point => {
            const z = from + (to - from) * u;
            // It sags between the ridge and the eaves.
            const y = ridge + (eave - ridge) * v - Math.sin(v * Math.PI) * 0.06;
            return [side * reach * v, y, z];
          },
          side > 0,
        ),
        { colour },
      );
      if (detail === 2) continue;
      part.add(
        'cloth',
        sheet(
          pick(detail, 10, 6, 1),
          pick(detail, 2, 1, 1),
          (u, v): Point => [
            side * (reach + 0.012 * Math.sin(u * Math.PI)),
            eave - v * (0.1 + 0.11 * Math.sin(u * Math.PI)),
            from + (to - from) * u,
          ],
          side > 0,
        ),
        { colour },
      );
    }
  }
  bar(
    part,
    'wood',
    [0, ridge - 0.02, -long - 0.06],
    [0, ridge - 0.02, long + 0.06],
    0.035,
    DARK,
    detail,
  );
  for (const side of [-1, 1])
    bar(
      part,
      'wood',
      [side * (reach - 0.03), eave - 0.02, -long],
      [side * (reach - 0.03), eave - 0.02, long],
      0.026,
      DARK,
      detail,
    );
}

const cart = (detail: Detail): Part =>
  making((part) => {
    // The bed: long boards on two beams, with planked sides.
    const boards = pick(detail, 6, 3, 1);
    for (let board = 0; board < boards; board++)
      part.box('wood', [(HALF * 2) / boards - 0.012, 0.06, LONG * 2], {
        at: [((board + 0.5) / boards - 0.5) * HALF * 2, BED, 0],
        colour: '#a37444',
        vary: 0.1,
      });
    for (const side of [-1, 1]) {
      // The shafts run on past the front, for somebody to pull.
      bar(
        part,
        'wood',
        [side * 0.5, BED - 0.08, -LONG],
        [side * 0.42, BED + 0.02, LONG + 1.12],
        0.05,
        DARK,
        detail,
      );
      for (const y of [0.13, 0.3])
        part.add('wood', rounded([0.05, 0.15, LONG * 2], 0.012, detail), {
          at: [side * HALF, BED + y, 0],
          colour: y > 0.2 ? '#2f7d6b' : '#276858',
          vary: 0.05,
        });
      cartWheel(part, [side * 0.8, 0.6, -0.15], 0.6, detail);
      for (const z of [-LONG + 0.08, LONG - 0.08]) {
        part.add('wood', rounded([0.09, 1.55, 0.09], 0.015, detail), {
          at: [side * (HALF + 0.02), BED + 0.68, z],
          colour: DARK,
        });
        // Arms that reach out to the edges of the awning.
        bar(part, 'wood', [side * HALF, 2.0, z], [side * 0.99, 2.22, z], 0.03, DARK, detail);
        bar(part, 'wood', [side * HALF, 2.26, z], [0, 2.69, z], 0.032, DARK, detail);
      }
    }
    for (const z of [-LONG, LONG])
      part.add('wood', rounded([HALF * 2, 0.32, 0.05], 0.012, detail), {
        at: [0, BED + 0.21, z],
        colour: '#2f7d6b',
      });
    bar(part, 'metal', [-0.86, 0.6, -0.15], [0.86, 0.6, -0.15], 0.04, IRON, detail);
    for (const side of [-1, 1])
      part.box('wood', [0.09, 0.26, 0.3], { at: [side * 0.5, 0.69, -0.15], colour: DARK });
    bar(
      part,
      'wood',
      [-0.44, BED, LONG + 0.98],
      [0.44, BED, LONG + 0.98],
      0.035,
      '#a37444',
      detail,
    );
    // Props that keep it level while it is parked.
    for (const side of [-1, 1])
      bar(
        part,
        'wood',
        [side * 0.45, 0, LONG + 0.32],
        [side * 0.45, BED - 0.02, LONG + 0.2],
        0.04,
        OAK,
        detail,
      );
    awning(part, detail);
    // Two rows of crates, on a stepped shelf.
    const rows: readonly (readonly [Goods, readonly [number, number], fill: string])[] = [
      [ball(0.07, ['#c9302a', '#d8443a']), [3, 4], '#c9302a'],
      [cabbage, [2, 3], '#8fbf52'],
      [ball(0.07, ['#f2a02a', '#ee8f22']), [3, 4], '#ee8f22'],
      [ball(0.115, ['#e9862a', '#d9731f'], 0.72), [2, 2], '#d9731f'],
      [loaf, [3, 2], '#b97834'],
      [ball(0.062, ['#8fb13a', '#a3c04a']), [4, 4], '#8fb13a'],
      [carrot, [5, 1], '#ef7d23'],
      [ball(0.06, ['#7a3f8f', '#8f4fa3']), [4, 4], '#7a3f8f'],
    ];
    for (const [index, [goods, count, fill]] of rows.entries()) {
      const [front, place] = [index < 4, index % 4];
      part.join(crate(goods, count, fill, detail), {
        at: [front ? 0.32 : -0.2, BED + (front ? 0.3 : 0.62), (place - 1.5) * 0.67],
        turn: [0, 0, -0.32],
      });
    }
    part.box('wood', [0.5, 0.3, 2.7], { at: [0.3, BED + 0.15, 0], colour: DARK });
    part.box('wood', [0.46, 0.6, 2.7], { at: [-0.24, BED + 0.3, 0], colour: OAK });
    if (detail === 2) return;
    // A lantern for the evening, and a round of cheese on the counter at the back.
    bar(part, 'metal', [0.9, 2.2, LONG - 0.08], [0.9, 2.06, LONG - 0.08], 0.01, IRON, detail);
    lantern(part, [0.9, 1.86, LONG - 0.08], 0.3, detail);
    part.add('matte', new CylinderGeometry(0.17, 0.17, 0.13, pick(detail, 26, 14, 8)), {
      at: [-0.5, BED + 0.38, LONG - 0.35],
      colour: '#e9b949',
    });
  });

function scene(detail: Detail): Part {
  const part = new Part();
  heap(part, [2.8, 0.05, 1.36], EARTH, detail);
  part.join(cart(detail), { at: [0.45, 0.02, 0], turn: [0, -Math.PI / 2, 0] });
  // A basket and a sack of flour, waiting on the ground.
  const basket: Point = [1.75, 0.03, 0.98];
  part.add('wood', new CylinderGeometry(0.24, 0.18, 0.26, pick(detail, 22, 12, 7)), {
    at: [basket[0], 0.16, basket[2]],
    colour: '#c49a5c',
  });
  if (detail < 2) {
    for (let index = 0; index < 8; index++) {
      const angle = index * 2.4;
      const out = index === 0 ? 0 : 0.13;
      ball(0.075, ['#d8443a', '#c9302a'])(
        part,
        [
          basket[0] + Math.sin(angle) * out,
          0.31 + (index === 0 ? 0.05 : 0),
          basket[2] + Math.cos(angle) * out,
        ],
        index,
        detail,
      );
    }
    for (const y of [0.09, 0.17, 0.25])
      part.add(
        'wood',
        new CylinderGeometry(0.19 + y * 0.18, 0.186 + y * 0.18, 0.028, 22, 1, true),
        {
          at: [basket[0], y + 0.01, basket[2]],
          colour: '#a37a42',
        },
      );
  }
  part.add(
    'cloth',
    clump([0.24, 0.3, 0.21], pick(detail, 16, 10, 6), pick(detail, 12, 8, 5), 0.07),
    {
      at: [2.2, 0.28, 0.82],
      colour: '#cdb488',
    },
  );
  part.add('cloth', new CylinderGeometry(0.12, 0.05, 0.14, pick(detail, 14, 8, 5)), {
    at: [2.2, 0.62, 0.82],
    colour: '#bfa577',
  });
  return part;
}

export default {
  build: (detail) => ({ static: scene(detail) }),
  shading: 0.4,
} satisfies ModelSource;
