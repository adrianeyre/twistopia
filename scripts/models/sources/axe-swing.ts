import { CylinderGeometry } from 'three';
import { PAINT, bar, barrel, beam, rounded, sheet, tube } from '../kit/fairground.ts';
import { rock, tree, tufts } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { along, around, blob, drum, hoop, spark, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { gable, log, sawn } from '../kit/rustic.ts';
import { doubleBench, frontDeck, lights, nameBoard, trunk } from '../kit/swings.ts';

/** These follow the Ride's definition. */
const AXLE = 10.4;
const ARM = 7.4;
const LEG = 2.7;
const FOOT = 4.4;
const TOP = 2.5;
const [WIDE, SEATS, OUT] = [4.48, 7, 0.55];

const WOODS = {
  bark: '#6d472b',
  pale: '#dcb27a',
  raw: '#c98f52',
  oak: '#8f5d33',
  dark: '#4d3120',
  steel: '#c3ccd4',
  bright: '#d3dce2',
  black: '#3a3f47',
  red: '#b3261e',
  gold: '#e2a93b',
  hide: '#6e3b22',
} as const;

/**
 * One side of the axe head, from the handle at 0 to the cutting edge at 1. The blades flare out to
 * a deep curve, as on a woodcutter's double axe.
 */
function headAt(share: number, up: number, side: number): Point {
  const flare = 0.62 + 1.2 * share ** 2.3;
  const bow = 0.42 * share ** 3 * (1 - (up * 1.05) ** 2);
  const x = 0.25 + share * 2.52 + bow;
  // Thick at the handle, and thin at the edge.
  const thick = 0.23 * (1 - share ** 1.6) + 0.05 * (1 - share) + 0.012;
  return [x, -0.25 + 0.2 * share + up * flare, side * thick];
}

function head(detail: Detail): Part {
  const part = new Part();
  const [out, up] = [pick(detail, 22, 12, 6), pick(detail, 20, 10, 5)];
  for (const end of [-1, 1])
    for (const side of [-1, 1]) {
      const face = (from: number, to: number, lift: number, wide = 1) =>
        sheet(
          Math.max(1, Math.round(out * (to - from))),
          up,
          (u, v) => {
            const [x, y, z] = headAt(from + (to - from) * u, (v * 2 - 1) * wide, side);
            return [end * x, y, z + side * lift];
          },
          side * end < 0,
        );
      // Dark forged iron, painted red in the middle, and ground bright along the edge.
      part.add('metal', face(0, 0.74, 0), { colour: WOODS.black });
      part.add('metal', face(0.74, 1, 0), { colour: WOODS.bright });
      if (detail === 2) continue;
      part.add('gloss', face(0.1, 0.62, 0.012, 0.84), { colour: WOODS.red });
      // A gold line round the paint, and a sun cut into the steel.
      const edge: Point[] = [];
      const spot = (u: number, v: number): Point => {
        const [x, y, z] = headAt(u, v * 0.84, side);
        return [end * x, y, z + side * 0.014];
      };
      for (let step = 0; step <= 8; step++) edge.push(spot(0.1 + (step / 8) * 0.52, -1));
      for (let step = 1; step <= 8; step++) edge.push(spot(0.62, -1 + (step / 8) * 2));
      for (let step = 1; step <= 8; step++) edge.push(spot(0.62 - (step / 8) * 0.52, 1));
      part.add('gold', tube(edge, 0.028, 1), { colour: PAINT.gold });
      for (const height of [-0.72, 0.72]) {
        const middle = headAt(0.46, height, side);
        const at: Point = [end * middle[0], middle[1], middle[2] + side * 0.02];
        drum(part, 'gold', at, 0.13, 0.03, PAINT.gold, detail);
        around(8, (angle) => {
          const reach = (size: number): Point => [
            at[0] + Math.sin(angle) * size,
            at[1] + Math.cos(angle) * size,
            at[2],
          ];
          bar(part, 'gold', reach(0.17), reach(0.27), 0.02, PAINT.gold, 1);
        });
      }
      for (let step = 1; step < 14; step++) {
        const [x, y, z] = headAt(0.74, -1 + (step / 14) * 2, side);
        spark(part, [end * x, y, z + side * 0.02], 0.045, detail);
      }
    }
  // The iron sleeve that holds both blades, and a wedge that keeps it tight.
  part.box('metal', [0.66, 1.42, 0.62], { at: [0, -0.25, 0], colour: WOODS.black }, 0.4);
  for (const y of [-0.98, 0.48])
    part.add('gold', rounded([0.74, 0.12, 0.7], 0.04, detail), {
      at: [0, y, 0],
      colour: PAINT.gold,
    });
  part.add('wood', new CylinderGeometry(0.25, 0.29, 0.62, pick(detail, 20, 10, 6)), {
    at: [0, -1.3, 0],
    colour: WOODS.oak,
  });
  sawn(part, [0, -1.62, 0], 0.28, [0, 0, 0], detail);

  // Seats hang on both faces, on a shelf of split wood.
  doubleBench(
    part,
    { y: 0, z: OUT, width: WIDE, seats: SEATS },
    { pad: WOODS.hide, wood: WOODS.pale, over: '#f0b32e' },
    detail,
  );
  for (const side of [-1, 1]) {
    part.box('wood', [WIDE + 0.24, 0.1, 0.36], {
      at: [0, -0.52, side * 1.12],
      colour: WOODS.pale,
      vary: 0.1,
    });
    for (const x of [-2.1, -0.75, 0.75, 2.1]) {
      bar(
        part,
        'metal',
        [x, -0.18, side * 0.24],
        [x, -0.18, side * 0.76],
        0.045,
        WOODS.black,
        detail,
      );
      bar(
        part,
        'metal',
        [x, -0.18, side * 0.72],
        [x, -0.56, side * 1.12],
        0.035,
        WOODS.black,
        detail,
      );
    }
  }
  return part;
}

/** The handle, which swings from the axle. It is oak, with a grip of red cord. */
function handle(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 22, 12, 6);
  const end = -ARM + 0.42;
  part.add(
    'wood',
    sheet(sides, pick(detail, 22, 10, 3), (u, v) => {
      const [angle, y] = [u * Math.PI * 2, end * (1 - v)];
      const swell = 1 + 0.16 * Math.cos(v * Math.PI * 2);
      return [Math.sin(angle) * 0.27 * swell, y, Math.cos(angle) * 0.21 * swell];
    }),
    {
      colour: (x, y, z) =>
        Math.sin(x * 40 + Math.sin(y * 1.7) * 3 + z * 9) > 0.55 ? WOODS.oak : WOODS.raw,
    },
  );
  const turns = pick(detail, 11, 11, 0);
  for (let turn = 0; turn < turns; turn++)
    part.add('cloth', new CylinderGeometry(0.33, 0.33, 0.12, sides), {
      at: [0, -1.1 - turn * 0.135, 0],
      size: [1, 1, 0.82],
      colour: turn % 4 === 3 ? WOODS.gold : WOODS.red,
    });
  if (detail < 2)
    for (const side of [-1, 1])
      lights(part, [0, -2.8, side * 0.235], [0, end, side * 0.2], 14, 0.045, detail);
  // The end of the handle carries the axle.
  drum(part, 'wood', [0, 0, 0], 0.62, 0.62, WOODS.oak, detail);
  for (const side of [-1, 1]) {
    drum(part, 'gold', [0, 0, side * 0.36], 0.46, 0.1, PAINT.gold, detail);
    drum(part, 'metal', [0, 0, side * 0.6], 0.3, 0.5, WOODS.black, detail);
  }
  return part;
}

/** A giant's log, split from end to end. The axe swings through the gap. */
function splitLog(part: Part, detail: Detail): void {
  const [half, radius] = [3.4, 0.92];
  for (const side of [-1, 1]) {
    const one = new Part();
    const place = (u: number, v: number): Point => {
      const angle = Math.PI * v;
      const bark =
        1 + (detail === 2 ? 0 : 0.045 * Math.sin(angle * 13 + u * 21) + 0.02 * Math.sin(u * 47));
      return [
        (u - 0.5) * 2 * half,
        Math.cos(angle) * radius * bark,
        Math.sin(angle) * radius * bark,
      ];
    };
    one.add(
      'wood',
      sheet(pick(detail, 26, 12, 4), pick(detail, 26, 12, 5), (u, v) => place(u, v), true),
      { colour: WOODS.bark },
    );
    one.add(
      'wood',
      sheet(
        pick(detail, 30, 14, 4),
        pick(detail, 8, 4, 2),
        (u, v) => [
          (u - 0.5) * 2 * half,
          (v - 0.5) * 2 * radius * 0.97,
          detail === 2 ? 0 : 0.03 * Math.sin(v * 23 + Math.sin(u * 5) * 2),
        ],
        true,
      ),
      { colour: (x, y) => (Math.sin(y * 16 + Math.sin(x * 1.3)) > 0.35 ? '#c08d54' : '#e3bd86') },
    );
    for (const end of [-1, 1])
      for (let ring = 0; ring < pick(detail, 5, 3, 1); ring++)
        one.add(
          'wood',
          new CylinderGeometry(
            radius * (1 - ring * 0.19),
            radius * (1 - ring * 0.19),
            0.06 + ring * 0.01,
            pick(detail, 18, 10, 6),
            1,
            false,
            -Math.PI / 2,
            Math.PI,
          ),
          {
            at: [end * (half - 0.02), 0, 0],
            turn: [0, 0, Math.PI / 2],
            colour: ring % 2 ? '#c08d54' : WOODS.pale,
          },
        );
    // Each half has rolled back a little, so that its cut face looks up at the axe.
    part.join(one, {
      at: [0, 0.95, side * 0.6],
      turn: [side * 0.6, side > 0 ? 0 : Math.PI, 0],
    });
  }
  if (detail === 2) return;
  // Chips fly from the cut and lie all round it.
  for (let chip = 0; chip < pick(detail, 54, 24, 0); chip++) {
    const angle = chip * 2.4;
    const out = 1.9 + ((chip * 0.37) % 1.9);
    part.add('wood', rounded([0.22, 0.05, 0.12], 0.015, 2), {
      at: [Math.sin(angle) * out * 1.9, 0.13, -0.4 + Math.cos(angle) * out * 0.85],
      turn: [0.15 * Math.sin(chip), chip, 0.2 * Math.cos(chip)],
      colour: chip % 3 ? WOODS.pale : WOODS.raw,
    });
  }
}

function woodpile(part: Part, [x, y, z]: Point, rows: number, long: number, detail: Detail): void {
  const radius = 0.24;
  for (let row = 0; row < rows; row++)
    for (let index = 0; index < rows - row; index++)
      log(
        part,
        [x, y + radius + row * radius * 1.74, z + (index - (rows - row - 1) / 2) * radius * 2.04],
        long + ((index + row) % 2) * 0.16,
        radius,
        0,
        detail === 0 ? 1 : 2,
      );
}

/** The woodcutter's cabin, built of logs, with a lit window and a smoking chimney. */
function cabin(part: Part, at: Point, turn: number, detail: Detail): void {
  const hut = new Part();
  const layers = detail === 2 ? 0 : 6;
  if (detail === 2) hut.box('wood', [2.9, 1.95, 2.4], { at: [0, 0.98, 0], colour: WOODS.bark });
  for (let layer = 0; layer < layers; layer++) {
    const y = 0.17 + layer * 0.31;
    for (const side of [-1, 1]) {
      trunk(hut, [-1.55, y, side * 1.1], [1.55, y, side * 1.1], 0.16, detail === 0 ? 1 : 2);
      trunk(
        hut,
        [side * 1.3, y + 0.15, -1.35],
        [side * 1.3, y + 0.15, 1.35],
        0.16,
        detail === 0 ? 1 : 2,
      );
    }
  }
  gable(
    hut,
    {
      left: -1.85,
      right: 1.85,
      front: 1.6,
      back: -1.6,
      eave: 1.95,
      ridge: 3.05,
      colour: WOODS.red,
      rows: pick(detail, 6, 4, 1),
    },
    detail,
  );
  for (const side of [-1, 1])
    hut.add(
      'wood',
      sheet(1, 1, (u, v) => [side * 1.3, 2 + v * 0.92, (u - 0.5) * 2.5 * (1 - v)], side > 0),
      { colour: WOODS.oak },
    );
  hut.box('wood', [0.78, 1.5, 0.12], { at: [-0.55, 0.78, 1.24], colour: '#2f6b4c' });
  hut.box('glow', [0.66, 0.56, 0.08], { at: [0.6, 1.16, 1.25], colour: '#ffc765' });
  hut.box('matte', [0.5, 1.5, 0.5], { at: [0.9, 2.95, -0.7], colour: '#8a8478' });
  if (detail < 2) {
    hut.box('wood', [0.05, 0.6, 0.12], { at: [0.6, 1.16, 1.27], colour: WOODS.dark });
    hut.box('wood', [0.7, 0.05, 0.12], { at: [0.6, 1.16, 1.27], colour: WOODS.dark });
    hut.add('gold', blob(1), { at: [-0.28, 0.78, 1.33], size: 0.05, colour: PAINT.gold });
  }
  part.join(hut, { at, turn: [0, turn, 0] });
}

function frame(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const z = side * LEG;
    const peak: Point = [0, AXLE, z];
    for (const end of [-1, 1]) {
      const foot: Point = [end * FOOT, 0.05, z];
      const tip = along(foot, peak, 1.13);
      const shift = side * end * 0.02;
      trunk(
        part,
        [foot[0], foot[1], foot[2] + shift],
        [tip[0], tip[1], tip[2] + shift],
        0.3,
        detail,
      );
      if (detail < 2)
        lights(
          part,
          [foot[0] * 0.92, 0.9, z + side * 0.34],
          [end * 0.35, AXLE - 0.8, z + side * 0.31],
          22,
          0.06,
          detail,
        );
      for (const turn of [-1, 0, 1])
        rock(part, [foot[0] + turn * 0.42, 0.15, z + (turn ? 0.2 : -0.34)], 0.36, detail);
    }
    for (const height of [5.5, 7.9]) {
      const reach = FOOT * (1 - height / AXLE) + 0.55;
      trunk(
        part,
        [-reach, height, z - side * 0.36],
        [reach, height, z - side * 0.36],
        0.17,
        detail,
      );
      if (detail < 2)
        for (const end of [-1, 1]) {
          // Rope lashings where the logs cross.
          const x = end * FOOT * (1 - height / AXLE);
          for (let turn = 0; turn < 4; turn++)
            part.add('cloth', rounded([0.09, 0.52, 0.86], 0.03, 1), {
              at: [x + (turn - 1.5) * 0.1, height, z - side * 0.14],
              turn: [0, 0, end * 0.4],
              colour: '#d2b077',
            });
        }
    }
    drum(part, 'metal', [0, AXLE, z], 0.62, 0.74, WOODS.black, detail);
    sawn(part, [0, AXLE, z + side * 0.42], 0.92, [Math.PI / 2, 0, 0], detail, 0.16);
    hoop(part, 'gold', [0, AXLE, z + side * 0.46], 0.93, 0.06, PAINT.gold, detail);
    if (detail < 2) {
      // Two small crossed axes on the end of the axle.
      for (const lean of [-0.72, 0.72]) {
        const axe = new Part();
        axe.box('wood', [0.09, 1.3, 0.06], { colour: WOODS.oak });
        axe.add('metal', new CylinderGeometry(0.34, 0.34, 0.05, 12, 1, false, 0.45, 2.24), {
          at: [-0.08, 0.42, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: WOODS.steel,
        });
        part.join(axe, {
          at: [0, AXLE, z + side * (lean > 0 ? 0.56 : 0.62)],
          turn: [0, side > 0 ? 0 : Math.PI, lean],
        });
      }
      around(18, (angle) =>
        spark(
          part,
          [Math.sin(angle) * 0.93, AXLE + Math.cos(angle) * 0.93, z + side * 0.53],
          0.05,
          detail,
        ),
      );
    }
  }
  bar(part, 'metal', [0, AXLE, -LEG - 0.2], [0, AXLE, LEG + 0.2], 0.2, WOODS.black, detail);
  return part;
}

function base(detail: Detail): Part {
  const part = frame(detail);
  surroundings(
    part,
    { halfWidth: 10.2, halfDepth: 5.7, entrance: -3, exit: 3, until: 5.5, plate: '#86a35c' },
    detail,
  );
  part.add('matte', new CylinderGeometry(1, 1.02, 0.05, pick(detail, 40, 20, 10)), {
    at: [0, 0.09, -0.6],
    size: [7.4, 1, 3.4],
    colour: '#c9a46c',
  });
  splitLog(part, detail);
  frontDeck(
    part,
    { top: TOP, half: 3.95, back: 1.85, front: 3.4, foot: 5.5, doors: [-3, 3], timber: WOODS.dark },
    detail,
  );
  nameBoard(
    part,
    'AXE SWING',
    {
      at: [0, 1.75, 3.62],
      high: 0.5,
      board: WOODS.dark,
      trim: WOODS.red,
      ink: PAINT.gold,
      posts: WOODS.oak,
    },
    detail,
  );
  cabin(part, [-7.9, 0.08, -3.2], 0.5, detail);
  woodpile(part, [7.6, 0.1, 3.7], 4, 2.2, detail);
  woodpile(part, [-6.3, 0.1, 4.3], 3, 1.5, detail);
  for (const [x, z, high] of [
    [8.7, -4.1, 5.4],
    [6.8, -4.5, 4.2],
    [9.4, -1.3, 4.6],
    [-9.4, 0.9, 4.4],
  ] as const)
    tree(part, 'pine', [x, 0.05, z], high, detail);
  // A chopping block, with an ordinary axe left in it, and other stumps.
  for (const [x, z, size] of [
    [-8.4, 3.6, 0.42],
    [8.5, 1.1, 0.36],
    [5.2, -4.4, 0.4],
  ] as const) {
    part.add('wood', new CylinderGeometry(size, size * 1.18, 0.62, pick(detail, 16, 10, 6)), {
      at: [x, 0.38, z],
      colour: WOODS.bark,
    });
    sawn(part, [x, 0.7, z], size * 0.96, [0, 0, 0], detail);
  }
  if (detail === 2) return part;
  beam(part, [-8.35, 0.82, 3.6], [-7.75, 1.55, 3.75], 0.06, WOODS.oak);
  part.add('metal', new CylinderGeometry(0.26, 0.26, 0.05, 12, 1, false, 0.5, 2.1), {
    at: [-8.5, 0.92, 3.58],
    turn: [Math.PI / 2, 0, -0.9],
    colour: WOODS.steel,
  });
  barrel(part, [-6, 0.09, -4.5], 1, detail);
  for (const [x, z, size] of [
    [9.3, 3.2, 0.4],
    [-9.5, -0.6, 0.45],
    [4.3, -4.9, 0.3],
    [-4.4, -4.7, 0.4],
  ] as const)
    rock(part, [x, 0.14, z], size, detail);
  // Toadstools and grass.
  for (const [x, z, size] of [
    [-7.3, 1.6, 0.34],
    [-7.75, 1.9, 0.24],
    [7.7, 0.6, 0.3],
    [6.3, 4.9, 0.26],
    [-9.3, 4.7, 0.3],
  ] as const) {
    part.add('matte', new CylinderGeometry(size * 0.28, size * 0.36, size, 8), {
      at: [x, 0.08 + size / 2, z],
      colour: PAINT.cream,
    });
    part.add('gloss', blob(detail, 14), {
      at: [x, 0.08 + size, z],
      size: [size * 0.8, size * 0.5, size * 0.8],
      colour: (px, py, pz) =>
        Math.sin((px - x) * 22) * Math.cos((pz - z) * 22 + py * 9) > 0.62 ? PAINT.white : WOODS.red,
    });
  }
  tufts(
    part,
    Array.from({ length: 34 }, (_, index) => [
      (index % 2 ? 1 : -1) * (7.6 + ((index * 0.73) % 2.4)),
      0.09,
      -5 + ((index * 1.37) % 9.8),
    ]),
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: base(detail), swing: handle(detail), cradle: head(detail) }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
