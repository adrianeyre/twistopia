import { Shape } from 'three';
import { Brush, HALF, circle, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import { spell } from '../kit/dark.ts';
import { PAINT } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part } from '../kit/part.ts';
import {
  ballSea,
  chute,
  cushion,
  lampString,
  netFence,
  pennant,
  playground,
  shrub,
  stairs,
  wayOf,
} from '../kit/play.ts';
import { star } from '../kit/round.ts';

const { ride, stretch } = wayOf('ball-pit-fort');

const RED = '#e2453c';
const YELLOW = '#f6c02f';
const BLUE = '#3a86d8';
const GREEN = '#4fb05a';
const PURPLE = '#9660c8';
const ORANGE = '#f08a34';
const BLOCKS = [RED, YELLOW, BLUE, GREEN, PURPLE, ORANGE] as const;
const WALK = 3;
const PIT = { west: -4.3, east: 4.6, north: -3.7, south: 4.6, floor: 0.25 };

/** Balls lie level in the pit, and thin out towards the way out at the front. */
const seaTop = (x: number, z: number): number => {
  const fall = Math.max(0, (x + z - 4.6) / 3.2);
  return 1.05 + Math.sin(x * 1.3) * Math.cos(z * 1.1) * 0.09 - Math.min(1, fall) * 0.72;
};

const picture = (kind: number): Shape => {
  if (kind % 3 === 0) return star(5, 0.3, 0.14);
  const shape = new Shape();
  if (kind % 3 === 1) {
    shape.absarc(0, 0, 0.26, 0, Math.PI * 2, false);
    return shape;
  }
  shape.moveTo(0, -0.26);
  shape.bezierCurveTo(-0.5, 0.04, -0.26, 0.36, 0, 0.14);
  shape.bezierCurveTo(0.26, 0.36, 0.5, 0.04, 0, -0.26);
  return shape;
};

/** A giant wooden toy block: coloured edges, a pale panel on each side, and a letter or a shape. */
function block(
  brush: Brush,
  at: Point,
  size: number,
  index: number,
  letter?: string,
  turn = 0,
): void {
  const own = brush.fresh();
  const colour = BLOCKS[index % 6] as string;
  const half = size / 2;
  cushion(own, [0, half, 0], [size, size, size], colour);
  if (brush.isNear) {
    for (const [side, yaw] of [0, HALF, Math.PI, -HALF].entries()) {
      const face = own.fresh();
      face.box(
        'gloss',
        [0, 0, half],
        [size * 0.76, size * 0.76, 0.03],
        PAINT.cream,
        undefined,
        0,
        0.01,
      );
      if (letter !== undefined && side % 2 === 0) {
        const sign = own.fresh();
        spell(sign.part, letter, size * 0.5, colour, 'gloss', brush.detail);
        face.put(sign, [0, 0, half + 0.02]);
      } else {
        face.cut(
          'gloss',
          picture(index + side),
          0.05,
          [0, 0, half + 0.02],
          BLOCKS[(index + side + 2) % 6] as string,
          undefined,
          size * 0.95,
        );
      }
      own.put(face, [0, half, 0], yaw);
    }
  }
  brush.put(own, at, turn);
}

/** A tower of blocks, which can have a round roof on posts. */
function tower(brush: Brush, [x, z]: Flat, first: number, levels: number, roof?: string): void {
  for (const level of upTo(levels)) block(brush, [x, level * 1.5, z], 1.5, first + level);
  if (roof === undefined) return;
  const top = levels * 1.5;
  for (const [dx, , dz] of circle(4, 0.78, 0, Math.PI / 4)) {
    brush.can('gloss', [x + dx, top + 0.95, z + dz], [0.11, 0.11, 1.9], PAINT.cream);
    brush.ball('gloss', [x + dx, top + 0.08, z + dz], 0.17, YELLOW);
  }
  brush.can('gloss', [x, top + 1.92, z], [1.0, 1.0, 0.14], YELLOW);
  brush.cone('gloss', [x, top + 2.7, z], [1.03, 1.45], roof);
  brush.ball('gloss', [x, top + 3.47, z], 0.18, YELLOW);
}

function base(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  playground(brush, ride, { paths: '#e8b25c' });

  // The back wall, two blocks thick, with a walk along the top of it.
  for (const [index, x] of [-4.5, -3, -1.5, 0, 1.5, 3, 4.5].entries()) {
    for (const level of [0, 1]) {
      block(
        brush,
        [x, level * 1.5, -5.75],
        1.5,
        index * 2 + level * 3 + 1,
        level ? 'BALLPIT'[index] : undefined,
      );
    }
  }
  tower(brush, [-6.0, -5.75], 0, 2);
  tower(brush, [6.0, -5.75], 4, 2);
  brush.box('cloth', [0, WALK - 0.02, -5.75], [13.5, 0.06, 1.46], '#5c6f9a');
  // The walk is fenced at the back, and at the front except where the slides begin.
  const rail = (from: number, to: number, z: number) => {
    const count = Math.max(1, Math.round((to - from) / 1.6));
    for (const index of upTo(count)) {
      const at = (share: number): Point => [from + ((to - from) * share) / count, WALK, z];
      netFence(brush, at(index), at(index + 1), index % 2 ? BLUE : RED);
    }
  };
  rail(-6.7, 5.0, -6.42);
  rail(-5.3, -2.1, -5.06);
  rail(2.1, 5.0, -5.06);
  for (const x of [-0.65, 0.65])
    netFence(brush, [x - 0.02, WALK, -5.06], [x + 0.02, WALK, -5.06], YELLOW);
  netFence(brush, [-6.7, WALK, -6.42], [-6.7, WALK, -4.1], GREEN);
  // A gate over the slides, with a big star.
  for (const side of [-1, 1]) {
    brush.can('gloss', [side * 2.1, WALK + 1.35, -5.05], [0.14, 0.14, 2.7], RED);
    brush.ball('gloss', [side * 2.1, WALK + 2.8, -5.05], 0.24, YELLOW);
  }
  for (const x of upTo(9)) {
    cushion(
      brush,
      [-1.8 + x * 0.45, WALK + 2.62 + Math.sin((x / 8) * Math.PI) * 0.35, -5.05],
      [0.48, 0.42, 0.42],
      BLOCKS[x % 6] as string,
    );
  }
  brush.cut('glow', star(5, 0.62, 0.28), 0.16, [0, WALK + 3.62, -5.05], '#ffe27a');

  // The stairs up the left side, on a wedge of blocks.
  stairs(
    brush,
    [
      [-6, 0, 5.3],
      [-6, WALK, -4],
    ],
    1.25,
    {
      tread: (index) => BLOCKS[index % 6] as string,
      side: PAINT.cream,
      rail: BLUE,
      material: 'gloss',
    },
  );
  brush.box('gloss', [-6, WALK - 0.06, -4.5], [1.35, 0.12, 1.1], YELLOW);
  for (const [z, level, index] of [
    [-3.4, 0, 2],
    [-3.4, 1, 5],
    [-1.9, 0, 0],
  ] as const) {
    block(brush, [-6, level * 1.2, z], 1.15, index);
  }

  // Two slides, one for each lane.
  for (const [lane, x] of ride.motion.lanes?.entries() ?? []) {
    const way = stretch([x, WALK, -4.95], [x, 0.4, 0.55], lane);
    chute(brush, way, lane ? BLUE : RED, { rim: YELLOW, wide: 0.56, wall: 0.4, each: 0.16 });
    for (const side of [-1, 1]) {
      brush.rod('gloss', [x + side * 0.5, 0.2, -2.7], [x + side * 0.5, 1.72, -2.7], 0.09, YELLOW);
    }
  }

  // The pit: a padded floor and wall, and the balls.
  const { west, east, north, south, floor } = PIT;
  brush.box(
    'gloss',
    [(west + east) / 2, floor / 2, (north + south) / 2],
    [east - west, floor, south - north],
    '#5aa0e0',
  );
  const pad = (from: Point, to: Point, count: number, first: number) => {
    const alongX = Math.abs(to[0] - from[0]) > Math.abs(to[2] - from[2]);
    const long = Math.hypot(to[0] - from[0], to[2] - from[2]) / count;
    for (const index of upTo(count)) {
      const share = (index + 0.5) / count;
      cushion(
        brush,
        [from[0] + (to[0] - from[0]) * share, 0.62, from[2] + (to[2] - from[2]) * share],
        alongX ? [long * 0.99, 1.24, 0.42] : [0.42, 1.24, long * 0.99],
        BLOCKS[(index + first) % 6] as string,
      );
    }
  };
  pad([west, 0, north - 0.5], [west, 0, south], 6, 0);
  pad([east + 0.1, 0, north - 0.5], [east + 0.1, 0, 3.1], 5, 2);
  pad([west - 0.2, 0, south], [1.0, 0, south], 4, 3);
  for (const x of [1.0, 4.7]) {
    cushion(brush, [x, 0.75, south - (x > 2 ? 1.5 : 0)], [0.5, 1.5, 0.5], YELLOW);
    brush.ball('gloss', [x, 1.68, south - (x > 2 ? 1.5 : 0)], 0.28, RED);
  }
  // A soft ramp leads down to the grass.
  brush.part.add('gloss', brush.wedge([3.4, 0.27, 1.7]), { at: [2.95, 0.0, 5.35], colour: GREEN });
  const clear = (x: number, z: number) =>
    // Nothing lies on the slides themselves.
    (ride.motion.lanes ?? []).some((lane) => Math.abs(x - lane) < 0.62 && z < 0.35);
  ballSea(
    brush,
    [west + 0.2, north - 0.3],
    [east - 0.1, south - 0.15],
    (x, z) => (clear(x, z) || (x > 3.2 && z > 4) ? Number.NaN : seaTop(x, z)),
    [RED, YELLOW, BLUE, GREEN, PURPLE, ORANGE, '#f58ab8', '#5ac8d8'],
    0.135,
  );
  // A few have rolled away.
  for (const [x, z, index] of [
    [2.1, 6.3, 0],
    [5.2, 5.6, 2],
    [-1.4, 5.5, 1],
    [-3.2, 6.1, 4],
    [0.3, 6.6, 3],
  ] as const) {
    brush.ball('gloss', [x, 0.16, z], 0.135, BLOCKS[index] as string);
  }

  // The front: two corner towers, and the name in blocks along the wall.
  tower(brush, [-3.3, 5.8], 1, 1, BLUE);
  for (const [index, letter] of [...'FORT'].entries()) {
    block(
      brush,
      [-1.75 + index * 0.98, 1.24, 4.6],
      0.86,
      index + 1,
      letter,
      (index % 2 ? 1 : -1) * 0.08,
    );
  }
  block(brush, [6.1, 0, -3.6], 1.2, 3, 'G');
  block(brush, [6.0, 0, -2.1], 1.0, 5, 'H', 0.3);
  // The jack-in-the-box jumps out of the first of these.
  // The crane has a mast at the back right corner.
  brush.can('gloss', [5.95, WALK + 1.05, -5.85], [0.34, 0.42, 2.1], YELLOW);
  for (const [x, z, size] of [
    [6.4, 1.2, 0.55],
    [6.3, 3.4, 0.45],
    [-5.0, 6.3, 0.35],
    [6.4, 6.6, 0.4],
  ] as const) {
    shrub(brush, [x, 0, z], size, YELLOW);
  }
  pennant(brush, [-2.1, WALK + 2.9, -5.05], 0.9, RED);
  pennant(brush, [2.1, WALK + 2.9, -5.05], 0.9, BLUE);
  const lamps = [RED, YELLOW, '#7ad0ff', '#9af08a'];
  lampString(brush, [-2.1, WALK + 2.8, -5.05], [-3.3, 4.9, 5.8], lamps, 1.2);
  lampString(brush, [2.1, WALK + 2.8, -5.05], [6.0, 3.6, 2.6], lamps, 0.9);
  brush.can('gloss', [6.0, 1.8, 2.6], [0.1, 0.14, 3.6], PURPLE);
  brush.ball('gloss', [6.0, 3.7, 2.6], 0.22, YELLOW);
  part.box('matte', [2.0, 0.02, 1.0], { at: [4.6, 0.04, 6.3], colour: '#e8b25c' });
  return part;
}

/** A toy crane, whose arm reaches along +Z. */
function crane(detail: Detail): Part {
  const brush = new Brush(detail);
  cushion(brush, [0, 0.15, -0.1], [1.1, 0.95, 1.3], RED);
  brush.box('glass', [0, 0.32, 0.56], [0.8, 0.42, 0.04], '#bfe6ff');
  cushion(brush, [0, 0.05, -0.95], [0.9, 0.6, 0.5], '#5c6f9a');
  for (const x of [-0.26, 0.26]) {
    brush.rod('gloss', [x, 0.55, 0.3], [x * 0.5, 1.6, 3.2], 0.06, YELLOW);
    brush.rod('gloss', [x, 0.75, -0.3], [x * 0.5, 1.72, 3.2], 0.045, YELLOW);
  }
  for (const rung of upTo(7)) {
    const share = rung / 6;
    const [wide, y, z] = [0.26 * (1 - share * 0.5), 0.55 + share * 1.05, 0.3 + share * 2.9];
    brush.rod('gloss', [-wide, y, z], [wide, y, z], 0.035, YELLOW);
  }
  brush.can('metal', [0, 1.62, 3.2], [0.17, 0.17, 0.3], '#8d949c', [0, 0, HALF]);
  brush.rod('metal', [0, 0.62, 3.2], [0, 1.6, 3.2], 0.02, '#4a505a');
  return brush.part;
}

export default {
  build: (detail) => {
    const brush = new Brush(detail);
    const spray = (first: number) =>
      brush.make((own) => {
        for (const index of upTo(pick(detail, 15, 9, 4))) {
          const angle = index * 2.4 + first;
          const up = index / 15;
          const out = 0.16 + up * 0.3;
          own.ball(
            'gloss',
            [Math.sin(angle) * out, up * 1.15 - 0.1, Math.cos(angle) * out],
            pick(detail, 0.135, 0.17, 0.27),
            BLOCKS[(index + first) % 6] as string,
          );
        }
      });
    return {
      static: base(detail),
      crane: crane(detail),
      hook: brush.make((own) => {
        own.rod('metal', [0, 0.1, 0], [0, 1.0, 0], 0.02, '#4a505a');
        own.can('gloss', [0, 0.05, 0], [0.16, 0.16, 0.22], RED);
        own.ball('gloss', [0, -0.35, 0], 0.36, YELLOW);
        own.cut('gloss', star(5, 0.2, 0.09), 0.06, [0, -0.35, 0.34], RED);
      }),
      fountain: spray(0),
      'fountain-two': spray(3),
      jack: brush.make((own) => {
        // A clown on a spring.
        for (const coil of upTo(pick(detail, 6, 4, 2))) {
          own.hoop('metal', [0, -1.0 + coil * 0.18, 0], [0.24, 0.035], '#b8c0c8', [HALF, 0, 0]);
        }
        own.cone('cloth', [0, 0.1, 0], [0.42, 0.6], PURPLE);
        own.turned(
          'cloth',
          [0, 0.28, 0],
          [
            [0, 0],
            [0.4, 0.02],
            [0.44, 0.09],
            [0.1, 0.14],
          ],
          YELLOW,
        );
        own.ball('skin', [0, 0.66, 0], 0.33, '#f6cfae');
        own.ball('gloss', [0, 0.64, 0.33], 0.1, RED);
        for (const side of [-1, 1]) {
          own.ball('gloss', [side * 0.12, 0.76, 0.28], [0.05, 0.07, 0.04], '#20242c');
          own.ball('cloth', [side * 0.33, 0.74, 0], 0.17, ORANGE);
          own.rod('cloth', [side * 0.2, 0.2, 0], [side * 0.62, 0.45, 0.15], 0.075, PURPLE);
          own.ball('cloth', [side * 0.66, 0.48, 0.17], 0.12, PAINT.white);
        }
        own.cone('cloth', [0, 1.15, 0], [0.24, 0.5], BLUE, [0, 0, 0.12]);
        own.ball('cloth', [-0.04, 1.42, 0], 0.09, YELLOW);
      }),
    };
  },
  shading: 0.45,
} satisfies ModelSource;
