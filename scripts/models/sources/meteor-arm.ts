import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, lathe, planks, rounded, sheet } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import { rock } from '../kit/landscape.ts';
import { Part, pick, resetRandom } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import {
  around,
  blob,
  bucket,
  cycle,
  drum,
  hoop,
  legs,
  plaque,
  polar,
  spark,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';
import { frontDeck, halo, harness, legLights, level, nameBoard } from '../kit/swings.ts';

/** These follow the Ride's definition. */
const AXLE = 10.2;
const DISC = -8.3;
const RING = 2.7;
const SEATS = 16;
const FLOOR = 1.42;
const LEG = 4.2;
const FOOT = 4.7;
/** The meteor, measured from the middle of the ring of seats. */
const [CORE, LIFT] = [1.42, 0.32];
const WELL = 1.78;
const EDGE = 3.62;

const SPACE = {
  night: '#1d2348',
  indigo: '#3a3f8f',
  violet: '#7a55c7',
  pale: '#dfe3f5',
  rock: '#4a3a3c',
  ember: '#6f4a42',
  lava: '#ff5a1c',
  flame: '#ff8a1f',
  hot: '#ffc93c',
  white: '#fff1b8',
  ash: '#6d6463',
  scorch: '#4c4546',
  sand: '#b99a78',
} as const;

/** Places spread evenly over a ball. Each is the middle of one plate of the meteor's crust. */
const PLATES: readonly Point[] = Array.from({ length: 26 }, (_, index) => {
  const y = 1 - ((index + 0.5) / 26) * 2;
  const angle = index * 2.39996 + 0.35 * Math.sin(index * 7.1);
  const out = Math.sqrt(1 - y * y);
  return [Math.sin(angle) * out, y, Math.cos(angle) * out];
});

/** How far a place on the crust is from the nearest crack. */
function crackAt(x: number, y: number, z: number): number {
  const wobble = 0.09 * Math.sin(x * 9 + y * 5) + 0.07 * Math.sin(z * 11 - y * 7);
  let [first, second] = [9, 9];
  for (const [px, py, pz] of PLATES) {
    const away = Math.hypot(x - px, y - py, z - pz) + wobble * 0.5;
    if (away < first) [first, second] = [away, first];
    else if (away < second) second = away;
  }
  return second - first;
}

/** Hot rock: a glowing ball, with a crust that has split into plates. */
function meteor(detail: Detail): Part {
  const part = new Part();
  part.add(
    'glow',
    new SphereGeometry(CORE * 0.93, pick(detail, 32, 18, 9), pick(detail, 22, 12, 6)),
    {
      colour: SPACE.lava,
    },
  );
  const crust = new SphereGeometry(1, pick(detail, 80, 40, 9), pick(detail, 54, 26, 6));
  const position = crust.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const crack = crackAt(x, y, z);
    const lump = 0.05 * Math.sin(x * 5 + z * 3) * Math.cos(y * 6 - x * 2);
    const depth = detail === 2 ? 0 : 0.26 * Math.max(0, 1 - crack / 0.13) ** 0.7;
    const size = CORE * (1 + lump - depth);
    position.setXYZ(index, x * size, y * size, z * size);
  }
  crust.computeVertexNormals();
  part.add('matte', crust, {
    colour: (x, y, z) => {
      const size = Math.hypot(x, y, z);
      const crack = crackAt(x / size, y / size, z / size);
      return crack < 0.2
        ? SPACE.ember
        : Math.sin(x * 6) * Math.sin(y * 7 + z * 5) > 0.4
          ? '#5a4748'
          : SPACE.rock;
    },
  });
  return part;
}

function disc(detail: Detail): Part {
  const part = new Part();
  part.join(meteor(detail), { at: [0, LIFT, 0] });
  // A steel ring carries the seats, on spokes that run between the riders.
  level(part, 'gloss', 3.02, 0.13, -0.2, SPACE.indigo, detail);
  level(part, 'gold', 3.02, 0.06, -0.06, PAINT.gold, detail);
  for (let spoke = 0; spoke < SEATS / 2; spoke++) {
    const angle = ((spoke * 2 + 0.5) / SEATS) * Math.PI * 2;
    bar(
      part,
      'metal',
      polar(angle, 1.2, -0.12),
      polar(angle, 3.0, -0.2),
      0.07,
      PAINT.steel,
      detail,
    );
  }
  if (detail < 2) {
    halo(part, 3.15, -0.2, 48, 0.055, detail);
    around(SEATS, (angle) => {
      const mid = angle + Math.PI / SEATS;
      part.add('gloss', plaque(star(4, 0.2, 0.07), 0.05, 1), {
        at: polar(mid, 3.17, -0.06),
        turn: [0, mid, 0],
        colour: SPACE.hot,
      });
    });
  }
  around(SEATS, (angle, index) => {
    const seat = new Part();
    const colour = cycle([SPACE.violet, SPACE.indigo], index);
    bucket(seat, { width: 0.62, colour, trim: SPACE.hot, back: 0.94 }, detail === 0 ? 1 : 2);
    seat.box('metal', [0.16, 0.16, 0.42], { at: [0, -0.12, 0.2], colour: PAINT.iron });
    harness(seat, SPACE.flame, detail);
    if (detail < 2)
      for (const side of [-1, 1]) spark(seat, [side * 0.27, 0.95, 0.24], 0.034, detail);
    part.join(seat, { at: polar(angle, RING, 0), turn: [0, angle, 0] });
  });
  return part;
}

/** One curling flame, from its root to its tip. */
function flame(part: Part, path: readonly Point[], thick: number, colour: string, detail: Detail) {
  part.add(
    'glow',
    sweep({
      path,
      rows: pick(detail, 14, 7, 3),
      sides: pick(detail, 8, 6, 4),
      radius: (share) =>
        Math.max(0.004, thick * Math.sin(Math.PI * Math.min(1, share) ** 0.55) ** 0.85),
    }),
    { colour },
  );
}

/** The arm: a steel column inside the flames that stream away behind the meteor. */
function arm(detail: Detail): Part {
  const part = new Part();
  const root = DISC + LIFT + CORE;
  bar(part, 'metal', [0, 0, 0], [0, root - 0.05, 0], 0.27, SPACE.night, detail);
  part.add(
    'metal',
    lathe(
      [
        [0.85, root - 0.42],
        [0.9, root - 0.16],
        [0.62, root + 0.05],
        [0.4, root + 0.3],
        [0.27, root + 0.75],
      ],
      pick(detail, 28, 14, 8),
    ),
    { colour: PAINT.iron },
  );
  const tongues = (
    count: number,
    colour: (index: number) => string,
    [out, low, long, thick]: readonly [number, number, number, number],
    lead: number,
  ) =>
    around(
      count,
      (angle, index) => {
        const reach = long * (0.74 + 0.26 * Math.sin(index * 2.7 + lead));
        const path = Array.from({ length: 7 }, (_, step): Point => {
          const share = step / 6;
          const turn = angle + share * 1.5;
          const wave = 0.13 * Math.sin(share * 7 + index * 1.9) * share;
          return polar(
            turn,
            out * (1 - share) ** 0.75 * (1 + 0.24 * Math.sin(share * 3.1)) + 0.26 + wave,
            low + share * reach,
          );
        });
        flame(part, path, thick, colour(index), detail);
      },
      lead,
    );
  tongues(
    pick(detail, 11, 11, 6),
    (index) => cycle([SPACE.lava, '#ff7426', '#f2431a'], index),
    [1.22, root - 0.9, 4.6, 0.36],
    0,
  );
  tongues(
    pick(detail, 9, 9, 4),
    (index) => cycle([SPACE.flame, '#ffa52e'], index),
    [0.86, root - 0.45, 5.6, 0.3],
    0.3,
  );
  tongues(pick(detail, 6, 6, 3), () => SPACE.hot, [0.45, root + 0.05, 5.1, 0.24], 0.7);
  // The hub at the axle, with lights up what shows of the arm.
  drum(part, 'gloss', [0, 0, 0], 0.72, 1.3, SPACE.indigo, detail);
  for (const side of [-1, 1]) {
    hoop(part, 'gold', [0, 0, side * 0.65], 0.72, 0.07, PAINT.gold, detail);
    drum(part, 'metal', [0, 0, side * 1.1], 0.34, 1, PAINT.steel, detail);
  }
  if (detail < 2)
    around(14, (angle) =>
      spark(part, [Math.sin(angle) * 0.75, Math.cos(angle) * 0.75, 0.4], 0.05, detail),
    );
  return part;
}

/** The floor, which sinks out of the way. There is a hole in it for the meteor. */
function floor(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 60, 30, 16);
  part.add(
    'metal',
    lathe(
      [
        [WELL, -0.12],
        [WELL, 0],
        [EDGE, 0],
        [EDGE, -0.12],
        [WELL, -0.12],
      ].reverse() as [number, number][],
      sides,
    ),
    { colour: '#6b7088' },
  );
  for (const radius of [WELL + 0.08, EDGE - 0.08])
    level(part, 'gloss', radius, 0.05, 0, SPACE.hot, detail);
  part.add('metal', new CylinderGeometry(3.1, 3.1, 0.5, pick(detail, 40, 20, 10), 1, true), {
    at: [0, -0.36, 0],
    colour: '#33384d',
  });
  if (detail < 2)
    around(SEATS, (angle, index) =>
      part.add('gloss', rounded([0.34, 0.02, 0.5], 0.008, 1), {
        at: polar(angle, 2.35, 0.004),
        turn: [0, angle, 0],
        colour: index % 2 ? SPACE.indigo : SPACE.violet,
      }),
    );
  return part;
}

/** Scorched earth that was thrown up into a rim, lower at the front, with lava in its cracks. */
function crater(part: Part, detail: Detail): void {
  const heightAt = (angle: number, out: number) => {
    const front = Math.max(0, Math.cos(angle)) ** 1.5;
    const high =
      0.95 * (1 - front) * (1 + 0.22 * Math.sin(angle * 5) + 0.12 * Math.sin(angle * 11));
    const [inner, crest, outer] = [3.7, 4.85, 7.1];
    if (out < inner) return 0;
    if (out < crest)
      return high * Math.sin((((out - inner) / (crest - inner)) * Math.PI) / 2) ** 1.4;
    return high * Math.max(0, 1 - (out - crest) / (outer - crest)) ** 1.8;
  };
  const place = (angle: number, out: number, lift = 0): Point => [
    Math.sin(angle) * out * 1.12,
    0.1 + heightAt(angle, out) + lift,
    Math.cos(angle) * out * 0.93,
  ];
  part.add(
    'matte',
    sheet(pick(detail, 84, 42, 20), pick(detail, 22, 11, 6), (u, v) => {
      const angle = -u * Math.PI * 2;
      const [x, y, z] = place(angle, 0.3 + v * 6.9);
      const rough = detail === 2 ? 0 : 0.045 * Math.sin(x * 5.1 + z * 3) * Math.cos(z * 4.3 - x);
      return [x, y + (v > 0.97 ? -0.03 : rough * Math.min(1, v * 2)), z];
    }),
    {
      colour: (x, y, z) => {
        const out = Math.hypot(x / 1.12, z / 0.93);
        const patch = Math.sin(x * 2.3 + z) * Math.cos(z * 2.9 - x);
        if (out > 6.3) return SPACE.sand;
        if (out < 3.8) return patch > 0.3 ? '#3b3536' : SPACE.scorch;
        return y > 0.75 ? '#8a7a72' : patch > 0.2 ? SPACE.ash : '#7d6c62';
      },
    },
  );
  if (detail === 2) return;
  around(11, (angle, index) => {
    if (Math.cos(angle) > 0.5) return;
    const path = Array.from({ length: 8 }, (_, step) =>
      place(
        angle + 0.09 * Math.sin(step * 2.3 + index),
        3.4 + step * (0.27 + (index % 3) * 0.06),
        0.015,
      ),
    );
    part.add(
      'glow',
      sweep({
        path,
        rows: pick(detail, 16, 8, 0),
        sides: 5,
        radius: (share) => 0.075 * (1 - share * 0.85),
      }),
      { colour: index % 2 ? SPACE.lava : SPACE.flame },
    );
  });
  around(17, (angle, index) => {
    if (Math.cos(angle) > 0.4) return;
    rock(part, place(angle, 4.7 + (index % 3) * 0.5, 0.05), 0.24 + (index % 4) * 0.09, detail, [
      '#4b4142',
      '#6c5f5b',
    ]);
  });
}

/** A small planet with rings, on the end of the axle. */
function planet(part: Part, at: Point, side: number, detail: Detail): void {
  const one = new Part();
  one.add('gloss', blob(detail, 30), {
    size: 0.86,
    colour: (_, y) =>
      cycle(['#e5743c', '#f2a65a', '#f8cf8d', '#e5743c', '#c9512f'], Math.floor((y + 0.86) * 5.2)),
  });
  for (const [radius, colour] of [
    [1.18, SPACE.pale],
    [1.36, SPACE.violet],
  ] as const)
    one.add(
      'gloss',
      lathe(
        [
          [radius - 0.08, 0.02],
          [radius + 0.08, 0.02],
          [radius + 0.08, -0.02],
          [radius - 0.08, -0.02],
          [radius - 0.08, 0.02],
        ].reverse() as [number, number][],
        pick(detail, 48, 24, 12),
      ),
      { colour },
    );
  if (detail < 2) halo(one, 1.48, 0, 28, 0.045, detail);
  part.join(one, { at, turn: [side * 0.42, 0, 0.3] });
}

function frame(part: Part, detail: Detail): void {
  for (const side of [-1, 1]) {
    const top: Point = [0, AXLE, side * LEG];
    const foot: Point = [FOOT, 0.1, side * LEG];
    legs(part, { top, foot, thick: 0.32, colour: SPACE.night, tie: 0.46 }, detail);
    legLights(part, { top, foot: [FOOT, 0.9, side * LEG], out: 0.32, count: 22 }, detail);
    drum(part, 'gloss', top, 0.6, 0.8, SPACE.indigo, detail);
    hoop(part, 'gold', [0, AXLE, side * (LEG - 0.4)], 0.6, 0.06, PAINT.gold, detail);
    planet(part, [0, AXLE, side * (LEG + 0.95)], side, detail);
    bar(part, 'metal', [0, AXLE, side * 1.5], [0, AXLE, side * LEG], 0.24, PAINT.steel, detail);
    if (detail === 2) continue;
    // Stars hang on the legs, bigger as they come down.
    for (const end of [-1, 1])
      for (const [index, share] of [0.2, 0.36, 0.66, 0.8].entries())
        part.add('glow', plaque(star(5, 0.36 - index * 0.05, 0.16 - index * 0.022), 0.08, 1), {
          at: [end * FOOT * (1 - share), 0.1 + (AXLE - 0.1) * share, side * (LEG + 0.38)],
          turn: [0, side > 0 ? 0 : Math.PI, index * 0.4],
          colour: index % 2 ? '#9fe4ff' : SPACE.hot,
        });
  }
}

/** A young dinosaur who has seen this before, in a tin hat. It looks along +X and up. */
function dinosaur(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.12,
    egg([0, 0.78, 0], [0.62, 0.45, 0.4]),
    limb([0.42, 0.95, 0], [0.86, 1.72, 0], 0.22, 0.13),
    egg([0.98, 1.86, 0], [0.27, 0.19, 0.19]),
    limb([-0.45, 0.72, 0], [-1.15, 0.32, 0], 0.27, 0.12),
    limb([-1.15, 0.32, 0], [-1.6, 0.4, 0.1], 0.12, 0.03),
    ...[-1, 1].flatMap((side) => [
      limb([0.32, 0.6, side * 0.24], [0.36, 0.1, side * 0.26], 0.16, 0.14),
      limb([-0.3, 0.6, side * 0.24], [-0.3, 0.1, side * 0.27], 0.18, 0.15),
    ]),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-1.75, -0.08, -0.6],
      [1.35, 2.2, 0.6],
      pick(detail, 0.055, 0.09, 0.26),
      (x, y, z) => {
        if (
          Math.hypot(x + 0.1, y - 1.25, z) < 0.36 ||
          Math.sin(x * 9) * Math.cos(z * 8 + y * 6) > 0.72
        )
          return '#3f9a83';
        return y < 0.62 && Math.abs(z) < 0.2 && Math.abs(x) < 0.5 ? '#d9efc2' : '#63c0a0';
      },
    ),
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', blob(1), { at: [1.07, 1.95, side * 0.13], size: 0.075, colour: PAINT.white });
    part.add('gloss', blob(1), { at: [1.11, 1.985, side * 0.165], size: 0.036, colour: '#1a1512' });
  }
  part.add('gloss', blob(1), { at: [1.24, 1.8, 0], size: [0.03, 0.055, 0.05], colour: '#5b2430' });
  // The hat is an upturned colander.
  part.add('metal', new SphereGeometry(0.26, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), {
    at: [0.92, 1.97, 0],
    turn: [0, 0, 0.22],
    size: [1, 0.8, 1],
    colour: '#b9c2cb',
  });
  part.add('metal', new CylinderGeometry(0.31, 0.31, 0.03, 18), {
    at: [0.92, 1.97, 0],
    turn: [0, 0, 0.22],
    colour: '#d5dbe0',
  });
  return part;
}

function telescope(part: Part, at: Point, detail: Detail): void {
  const one = new Part();
  around(3, (angle) =>
    bar(one, 'wood', polar(angle, 0.55, 0), [0, 1.35, 0], 0.045, PAINT.oak, detail),
  );
  const [from, to]: [Point, Point] = [
    [0.35, 1.2, 0],
    [-0.75, 1.95, 0],
  ];
  bar(one, 'gold', from, to, 0.13, PAINT.brass, detail);
  bar(one, 'gold', [-0.62, 1.86, 0], [-0.86, 2.02, 0], 0.18, PAINT.gold, detail);
  bar(one, 'metal', [0.34, 1.21, 0], [0.52, 1.09, 0], 0.07, PAINT.iron, detail);
  part.join(one, { at });
}

function base(detail: Detail): Part {
  resetRandom();
  const part = new Part();
  surroundings(
    part,
    { halfWidth: 10.2, halfDepth: 7.2, entrance: -3, exit: 3, until: 6.9, plate: SPACE.sand },
    detail,
  );
  crater(part, detail);
  frame(part, detail);
  // The well under the meteor, with a glow at the bottom.
  part.add('metal', new CylinderGeometry(1.7, 1.7, 0.34, pick(detail, 36, 18, 10), 1, true), {
    at: [0, 0.25, 0],
    colour: '#33384d',
  });
  part.add('glow', new CylinderGeometry(1.5, 1.5, 0.05, pick(detail, 30, 16, 10)), {
    at: [0, 0.15, 0],
    colour: SPACE.lava,
  });

  frontDeck(
    part,
    {
      top: FLOOR,
      half: 3.95,
      back: EDGE + 0.06,
      front: 5.3,
      foot: 6.9,
      doors: [-3, 3],
      boards: '#8d93b8',
      timber: SPACE.night,
    },
    detail,
  );
  // More boards fill the corners between the straight deck and the round floor.
  const count = pick(detail, 14, 7, 3);
  for (const side of [-1, 1])
    for (let index = 0; index < count; index++) {
      const [near, far] = [index / count, (index + 1) / count].map(
        (share) => 1.1 + share * 2.45,
      ) as [number, number];
      const back = Math.sqrt(Math.max(0, (EDGE + 0.06) ** 2 - near ** 2));
      const from = Math.max(2.1, back);
      planks(
        part,
        [(side * (near + far)) / 2, FLOOR, (from + EDGE + 0.06) / 2],
        [far - near - 0.012, EDGE + 0.06 - from],
        '#8d93b8',
        2,
      );
    }
  for (const side of [-1, 1])
    part.box('wood', [0.14, FLOOR - 0.1, 0.14], {
      at: [side * 3.45, (FLOOR - 0.1) / 2, 2.25],
      colour: SPACE.night,
    });
  nameBoard(
    part,
    'METEOR ARM',
    {
      at: [0, 1.35, 5.62],
      high: 0.46,
      board: SPACE.night,
      trim: SPACE.lava,
      ink: SPACE.hot,
      inkIs: 'glow',
      posts: SPACE.indigo,
    },
    detail,
  );

  part.join(dinosaur(detail), { at: [-8.6, 0.09, 4.2], turn: [0, 0.35, 0], size: 1.15 });
  part.join(dinosaur(detail === 0 ? 1 : 2), {
    at: [-8.9, 0.09, 5.9],
    turn: [0, 0.1, 0],
    size: 0.6,
  });
  const watcher = new Part();
  character(
    watcher,
    {
      skin: '#8d5a3c',
      coat: SPACE.violet,
      trim: SPACE.hot,
      legs: SPACE.night,
      boots: '#2a2320',
      hair: '#e9e4da',
      beard: true,
      hat: 'cone',
      hatColour: SPACE.indigo,
    },
    [
      [-0.3, 1.02, 0.36],
      [0.45, 1.95, 0.2],
    ],
    detail,
  );
  part.join(watcher, { at: [8.75, 0.09, 4.5], turn: [0, -1.5, 0] });
  telescope(part, [7.9, 0.09, 4.5], detail);
  // Smaller meteors that came down with the big one.
  for (const [x, z, size] of [
    [8.6, -4.8, 0.85],
    [-8.7, -5.2, 0.6],
    [8.9, 1, 0.45],
    [-8.9, 0.2, 0.42],
  ] as const) {
    part.join(meteor(detail === 0 ? 1 : 2), {
      at: [x, 0.05 + size * 0.75, z],
      size: size / CORE,
      turn: [x, z, 0],
    });
    if (detail < 2)
      around(9, (angle) =>
        rock(
          part,
          [x + Math.sin(angle) * size * 1.35, 0.12, z + Math.cos(angle) * size * 1.35],
          size * 0.32,
          detail,
          ['#5c4f4c', '#83736b'],
        ),
      );
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    swing: arm(detail),
    disc: disc(detail),
    floor: floor(detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
