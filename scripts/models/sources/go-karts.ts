import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/go-karts.json' with { type: 'json' };
import { courseOf } from '../../../src/simulation/rides/course.ts';
import {
  PAINT,
  archway,
  bar,
  beam,
  bulb,
  fenceRound,
  finial,
  flag,
  planks,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import {
  bale,
  beside,
  bush,
  chequers,
  edging,
  lawn,
  letters,
  ribbon,
  tufts,
  tyreStack,
} from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, limb, sculpt, slab } from '../kit/sculpt.ts';

type Point = [number, number, number];

const { motion } = definition;
const { ground, floor: FLOOR } = motion;
const { grid } = ground;
const course = courseOf(ground);
const HALF = ground.width / 2;
const LAP = course.length;
const TARMAC = '#4a4c52';
const RUBBER = '#1f2024';

/** Barriers stand just outside the edge that the karts cannot cross. */
const BARRIER = HALF + 0.12;
/** Where the grid is, the front of the road is open, so that people can walk to the karts. */
const OPEN = { from: LAP - 23.5, to: LAP - 0.1 };

function road(part: Part, detail: Detail): void {
  const step = pick(detail, 0.9, 1.6, 3);
  const lay = (left: number, right: number, y: number, colour: string, from = 0, to = LAP) =>
    part.add('matte', ribbon(course, { from, to, left, right, y }, step), { colour });
  part.add(
    'matte',
    ribbon(
      course,
      { from: 0, to: LAP, left: -HALF - 0.5, right: HALF + 0.5, y: FLOOR - 0.02 },
      step,
    ),
    {
      colour: '#8d887c',
    },
  );
  part.add(
    'matte',
    ribbon(course, { from: 0, to: LAP, left: -HALF, right: HALF, y: FLOOR }, step),
    {
      colour: (x, _, z) => (Math.sin(x * 2.3) * Math.sin(z * 2.9 + x) > 0.2 ? '#4f5157' : TARMAC),
    },
  );
  if (detail === 2) return;
  // Darker lines where the tyres have been.
  for (const [left, right] of [
    [-0.75, -0.5],
    [0.15, 0.4],
  ] as const) {
    lay(left, right, FLOOR + 0.005, '#3f4147');
  }
  for (const side of [-1, 1]) {
    const edge = side * (HALF - 0.16);
    lay(
      Math.min(edge, edge + side * 0.08),
      Math.max(edge, edge + side * 0.08),
      FLOOR + 0.008,
      PAINT.white,
    );
  }
  // A box is painted round each mark, and the start line is chequered.
  for (let mark = 0; mark < grid.cars; mark++) {
    const at = LAP - grid.first - mark * grid.apart;
    const [front, back] = [at + 1.08, at - 0.2];
    lay(grid.right - 0.72, grid.right + 0.72, FLOOR + 0.009, PAINT.white, front, front + 0.09);
    for (const side of [-0.72, 0.65]) {
      lay(grid.right + side, grid.right + side + 0.07, FLOOR + 0.009, PAINT.white, back, front);
    }
  }
  const square = 0.38;
  for (let across = 0; across < 12; across++) {
    for (let row = 0; row < 3; row++) {
      const left = -HALF + 0.02 + across * square;
      lay(
        left,
        left + square,
        FLOOR + 0.01,
        (across + row) % 2 ? RUBBER : PAINT.white,
        2.2 + row * square,
        2.2 + (row + 1) * square,
      );
    }
  }
  // Red and white kerbs on the inside and the outside of every bend.
  const block = detail === 0 ? 0.55 : 1.1;
  const count = Math.round(LAP / block);
  for (let index = 0; index < count; index++) {
    const from = (index / count) * LAP;
    const { bend } = course.at(from);
    if (Math.abs(bend) < 0.1) continue;
    for (const side of [-1, 1]) {
      const [a, b] = [side * (HALF - 0.42), side * (HALF - 0.02)];
      part.add(
        'gloss',
        ribbon(
          course,
          {
            ...{
              from,
              to: ((index + 1) / count) * LAP,
              left: Math.min(a, b),
              right: Math.max(a, b),
            },
            y: side > 0 ? [FLOOR + 0.012, FLOOR + 0.05] : [FLOOR + 0.05, FLOOR + 0.012],
          },
          1,
        ),
        { colour: index % 2 ? PAINT.red : PAINT.white },
      );
    }
  }
}

function barriers(part: Part, detail: Detail): void {
  const size = pick(detail, 1.45, 1.45, 5);
  const count = Math.round(LAP / size);
  for (let index = 0; index < count; index++) {
    const [from, to] = [(index / count) * LAP, ((index + 1) / count) * LAP];
    for (const side of [-1, 1]) {
      if (side > 0 && from >= OPEN.from && to <= OPEN.to) continue;
      const wall = (out: number, y: number) => [side * (BARRIER + out), FLOOR + y] as const;
      const outline = [
        wall(0, -0.1),
        wall(0, 0.1),
        wall(0.05, 0.34),
        wall(0.07, 0.5),
        wall(0.21, 0.5),
        wall(0.24, 0.34),
        wall(0.29, 0.1),
        wall(0.29, -0.1),
      ];
      const gap = detail === 0 ? 0.004 : 0;
      part.add(
        'gloss',
        edging(
          course,
          { from: from + gap, to: to - gap },
          side > 0 ? outline : outline.toReversed(),
          pick(detail, 0.7, 1.5, 5),
        ),
        { colour: index % 2 ? PAINT.red : PAINT.white, vary: 0.04 },
      );
    }
  }
  // Tyres are stacked behind the barrier on the outside of each bend.
  for (let at = 0; at < LAP; at += pick(detail, 0.62, 0.62, 1.8)) {
    const { bend } = course.at(at);
    if (Math.abs(bend) < 0.17) continue;
    const side = Math.sign(bend);
    const spot = beside(course, at, side * (BARRIER + 0.62), 0.02);
    if (Math.abs(spot[0]) > 17.2 || Math.abs(spot[2]) > 11.2) continue;
    const stripe = Math.floor(at / 1.24) % 2 ? PAINT.white : '#c8322b';
    tyreStack(part, spot, 4, 0.29, [RUBBER, RUBBER, stripe, RUBBER], detail);
  }
}

/** The bridge over the start, with the name, a chequered board and starting lamps. */
function gantry(part: Part, detail: Detail): void {
  const at = 2.6;
  const [left, right] = [-HALF - 0.95, HALF + 0.95].map((side) => beside(course, at, side, 0)) as [
    Point,
    Point,
  ];
  const { heading } = course.at(at);
  const middle: Point = [(left[0] + right[0]) / 2, 0, (left[2] + right[2]) / 2];
  const frame = new Part();
  const wide = HALF + 0.95;
  for (const x of [-wide, wide]) {
    for (const [dx, dz] of [
      [-0.16, -0.16],
      [0.16, -0.16],
      [0.16, 0.16],
      [-0.16, 0.16],
    ] as const) {
      bar(frame, 'metal', [x + dx, 0, dz], [x + dx, 4.75, dz], 0.035, PAINT.steel, detail);
    }
    if (detail < 2) {
      for (let y = 0.2; y < 4.6; y += 0.55) {
        for (const dz of [-0.16, 0.16]) {
          bar(frame, 'metal', [x - 0.16, y, dz], [x + 0.16, y + 0.55, dz], 0.018, PAINT.steel, 1);
          bar(frame, 'metal', [x + dz, y, -0.16], [x + dz, y + 0.55, 0.16], 0.018, PAINT.steel, 1);
        }
      }
    }
    frame.box('matte', [0.7, 0.3, 0.7], { at: [x, 0.12, 0], colour: PAINT.concrete });
    finial(frame, [x, 4.75, 0], 0.28, detail);
  }
  frame.add('gloss', rounded([wide * 2 + 0.5, 0.98, 0.34], 0.06, detail), {
    at: [0, 4.05, 0],
    colour: '#20232b',
  });
  for (const face of [0, Math.PI]) {
    const out = face ? -1 : 1;
    letters(
      frame,
      'GO KARTS',
      { at: [0, 4.05, out * 0.22], turn: [0, face, 0], height: 0.56, colour: PAINT.yellow },
      detail,
    );
    chequers(frame, [0, 3.3, out * 0.1], [wide * 2 + 0.3, 0.4], 0.2, face, detail);
    if (detail === 2) continue;
    // Five starting lamps in a black case.
    frame.add('matte', rounded([1.7, 0.36, 0.18], 0.05, detail), {
      at: [0, 2.9, out * 0.05],
      colour: '#17181c',
    });
    for (let lamp = 0; lamp < 5; lamp++) {
      frame.add('bulb', new CylinderGeometry(0.1, 0.1, 0.05, pick(detail, 16, 9, 6)), {
        at: [(lamp - 2) * 0.31, 2.9, out * 0.16],
        turn: [Math.PI / 2, 0, 0],
        colour: '#58e07a',
      });
    }
  }
  for (let index = 0; index < 18; index++) {
    bulb(
      frame,
      [((index + 0.5) / 18 - 0.5) * (wide * 2 + 0.4), 4.6, 0],
      0.05,
      (1 + (detail === 2 ? 1 : 0)) as Detail,
    );
  }
  for (const x of [-1.6, 1.6])
    flag(frame, [x, 4.55, 0], 1.3, x < 0 ? PAINT.yellow : PAINT.red, detail);
  // The board faces the karts as they come.
  part.join(frame, { at: middle, turn: [0, heading, 0] });
}

/** Covered benches in the middle, where friends can watch. */
function stand(part: Part, [x, , z]: Point, detail: Detail): void {
  const box = new Part();
  for (let row = 0; row < 3; row++) {
    const [y, back] = [0.35 + row * 0.4, 0.75 - row * 0.75];
    box.box('wood', [5.6, 0.07, 0.72], { at: [0, y - 0.03, back], colour: PAINT.pine, vary: 0.1 });
    box.box('wood', [5.6, y, 0.06], { at: [0, y / 2, back + 0.35], colour: PAINT.darkOak });
    box.box('gloss', [5.4, 0.06, 0.3], {
      at: [0, y + 0.42, back - 0.14],
      colour: row % 2 ? PAINT.cream : PAINT.blue,
    });
    if (detail < 2) {
      for (const leg of [-2.4, -0.8, 0.8, 2.4]) {
        box.box('metal', [0.05, 0.4, 0.2], { at: [leg, y + 0.2, back - 0.14], colour: PAINT.iron });
      }
    }
  }
  for (const side of [-2.85, 2.85]) {
    bar(box, 'gloss', [side, 0, 1.0], [side, 2.75, 1.0], 0.05, PAINT.white, detail);
    bar(box, 'gloss', [side, 0, -1.25], [side, 3.35, -1.25], 0.05, PAINT.white, detail);
  }
  const stripes = 12;
  for (let stripe = 0; stripe < stripes; stripe++) {
    const cloth = (u: number, v: number): Point => [
      ((stripe + u) / stripes - 0.5) * 6.1,
      2.72 + v * 0.66 - Math.sin(v * Math.PI) * 0.1 + Math.sin(u * Math.PI) * 0.03,
      1.3 - v * 2.7,
    ];
    const colour = stripe % 2 ? PAINT.cream : PAINT.red;
    box.add('cloth', sheet(pick(detail, 3, 1, 1), pick(detail, 6, 3, 1), cloth), { colour });
    box.add(
      'cloth',
      sheet(
        1,
        pick(detail, 6, 3, 1),
        (u, v) => {
          const [cx, cy, cz] = cloth(u, v);
          return [cx, cy - 0.03, cz];
        },
        true,
      ),
      { colour },
    );
    if (detail === 2) continue;
    const middle = ((stripe + 0.5) / stripes - 0.5) * 6.1;
    for (const face of [0, Math.PI]) {
      box.add(
        'cloth',
        sheet(5, 1, (u, v) => [
          -Math.cos(u * Math.PI) * 0.25 * v,
          -Math.sin(u * Math.PI) * 0.24 * v,
          0,
        ]),
        { at: [middle, 2.72, 1.3], turn: [0, face, 0], colour },
      );
    }
  }
  part.join(box, { at: [x, FLOOR - 0.02, z] });
}

function podium(part: Part, [x, , z]: Point, turn: number, detail: Detail): void {
  const box = new Part();
  for (const [place, dx, height, colour] of [
    ['1', 0, 0.8, PAINT.yellow],
    ['2', -0.95, 0.55, PAINT.cream],
    ['3', 0.95, 0.38, '#c98a52'],
  ] as const) {
    box.add('gloss', rounded([0.92, height, 0.9], 0.03, detail), {
      at: [dx, height / 2, 0],
      colour,
    });
    letters(
      box,
      place,
      { at: [dx, height / 2, 0.46], height: height * 0.62, colour: PAINT.navy },
      detail,
    );
  }
  if (detail < 2) {
    // A golden cup on the top step.
    const cup = blend(
      0.03,
      egg([0, 0.34, 0], [0.17, 0.2, 0.17]),
      limb([0, 0.02, 0], [0, 0.2, 0], 0.1, 0.035),
    );
    box.add(
      'gold',
      sculpt(
        cup,
        [-0.24, 0, -0.24],
        [0.24, 0.6, 0.24],
        pick(detail, 0.03, 0.06, 0.1),
        () => PAINT.gold,
      ),
      { at: [0, 0.8, 0] },
    );
    for (const side of [-1, 1]) {
      box.add('gold', new TorusGeometry(0.09, 0.018, 6, 14), {
        at: [side * 0.18, 1.18, 0],
        colour: PAINT.gold,
      });
    }
  }
  part.join(box, { at: [x, FLOOR - 0.02, z], turn: [0, turn, 0] });
}

/** A tower for whoever starts the race. */
function tower(part: Part, [x, , z]: Point, detail: Detail): void {
  const top = 2.5;
  const box = new Part();
  for (const dx of [-0.85, 0.85]) {
    for (const dz of [-0.85, 0.85]) {
      beam(box, [dx * 1.15, 0, dz * 1.15], [dx, 5, dz], 0.13, PAINT.oak);
    }
    if (detail < 2) {
      beam(box, [dx, 0.3, -0.95], [dx, top - 0.1, 0.95], 0.08, PAINT.oak);
      beam(box, [-0.95, 0.3, dx], [0.95, top - 0.1, dx], 0.08, PAINT.oak);
    }
  }
  planks(box, [0, top, 0], [2.1, 2.1], PAINT.pine, detail);
  for (let side = 0; side < 4; side++) {
    const turn = (side * Math.PI) / 2;
    const at: Point = [Math.sin(turn) * 0.98, top + 0.42, Math.cos(turn) * 0.98];
    chequers(box, at, [2, 0.6], 0.2, turn, detail);
    box.box('gloss', [2.1, 0.07, 0.12], {
      at: [at[0], top + 0.76, at[2]],
      turn: [0, turn, 0],
      colour: PAINT.red,
    });
  }
  const roof = (u: number, v: number): Point => {
    const angle = u * Math.PI * 2 + Math.PI / 4;
    const reach = 1.75 * (1 - v);
    return [Math.sin(angle) * reach, 4.75 + v ** 1.2 * 1.05, Math.cos(angle) * reach];
  };
  box.add('gloss', sheet(4, pick(detail, 6, 3, 1), roof).toNonIndexed(), { colour: PAINT.red });
  box.add(
    'gloss',
    sheet(
      4,
      1,
      (u, v) => [roof(u, v)[0], roof(u, v)[1] - 0.03, roof(u, v)[2]],
      true,
    ).toNonIndexed(),
    {
      colour: PAINT.cream,
    },
  );
  finial(box, [0, 5.75, 0], 0.26, detail);
  if (detail < 2) {
    // A clock that counts the race down, and a bell.
    box.add('gloss', new CylinderGeometry(0.42, 0.42, 0.1, pick(detail, 28, 14, 8)), {
      at: [0, 4.2, 1.02],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.white,
    });
    box.add('gold', new TorusGeometry(0.42, 0.04, 6, pick(detail, 28, 14, 8)), {
      at: [0, 4.2, 1.06],
      colour: PAINT.gold,
    });
    for (let hour = 0; hour < 12; hour++) {
      const angle = (hour / 12) * Math.PI * 2;
      box.box('matte', [0.03, 0.08, 0.02], {
        at: [Math.sin(angle) * 0.33, 4.2 + Math.cos(angle) * 0.33, 1.075],
        turn: [0, 0, -angle],
        colour: '#1b1c20',
      });
    }
    box.box('matte', [0.035, 0.3, 0.02], {
      at: [0.06, 4.31, 1.085],
      turn: [0, 0, -0.5],
      colour: '#1b1c20',
    });
    box.box('matte', [0.045, 0.2, 0.02], {
      at: [-0.08, 4.16, 1.085],
      turn: [0, 0, 1.2],
      colour: '#1b1c20',
    });
    for (let rung = 0; rung < 8; rung++) {
      bar(
        box,
        'wood',
        [-0.3, 0.3 + rung * 0.29, -1.12],
        [0.3, 0.3 + rung * 0.29, -1.12],
        0.025,
        PAINT.oak,
        1,
      );
    }
    for (const dx of [-0.3, 0.3])
      bar(box, 'wood', [dx, 0, -1.12], [dx, top + 0.1, -1.12], 0.035, PAINT.oak, 1);
  }
  part.join(box, { at: [x, 0.02, z] });
}

/** A tall lamp that lights the road after dark. */
function mast(part: Part, [x, , z]: Point, turn: number, detail: Detail): void {
  const lamp = new Part();
  bar(lamp, 'metal', [0, 0, 0], [0, 5.6, 0], 0.075, PAINT.steel, detail);
  lamp.box('matte', [0.5, 0.25, 0.5], { at: [0, 0.1, 0], colour: PAINT.concrete });
  lamp.add('metal', rounded([1.5, 0.1, 0.1], 0.03, detail), {
    at: [0, 5.55, 0.05],
    colour: PAINT.steel,
  });
  for (const dx of [-0.5, 0.5]) {
    lamp.add('matte', rounded([0.56, 0.42, 0.2], 0.04, detail), {
      at: [dx, 5.62, 0.16],
      turn: [0.6, 0, 0],
      colour: '#2a2d33',
    });
    lamp.add('bulb', rounded([0.46, 0.32, 0.06], 0.02, detail), {
      at: [dx, 5.56, 0.25],
      turn: [0.6, 0, 0],
      colour: '#fff3d0',
    });
  }
  part.join(lamp, { at: [x, 0, z], turn: [0, turn, 0] });
}

/** The covered walk in front of the grid, with a step down to the road. */
function pit(part: Part, detail: Detail): void {
  const z = 10.2;
  part.box('matte', [26, 0.1, 3.4], { at: [-1.6, 0.05, 10.35], colour: PAINT.concrete }, 1.4);
  part.box('gloss', [23.2, 0.02, 0.12], { at: [-2.6, 0.105, 8.72], colour: PAINT.yellow });
  for (const x of [-12, -8.4, 0, 6]) {
    // Parasols with a bench under each.
    bar(part, 'metal', [x, 0.1, z], [x, 2.55, z], 0.04, PAINT.white, detail);
    const colour = x === -8.4 || x === 6 ? PAINT.blue : PAINT.red;
    const sides = 8;
    for (let index = 0; index < sides; index++) {
      const panel = (u: number, v: number): Point => {
        const angle = ((index + u) / sides) * Math.PI * 2;
        const reach = v * 1.05;
        return [
          x + Math.sin(angle) * reach,
          2.62 - v ** 1.4 * 0.42 + Math.sin(u * Math.PI) * 0.03 * v,
          z + Math.cos(angle) * reach,
        ];
      };
      const paint = index % 2 ? PAINT.cream : colour;
      part.add('cloth', sheet(pick(detail, 3, 1, 1), pick(detail, 4, 2, 1), panel, true), {
        colour: paint,
      });
      part.add(
        'cloth',
        sheet(1, 2, (u, v) => {
          const [px, py, pz] = panel(u, v);
          return [px, py - 0.03, pz];
        }),
        { colour: paint },
      );
    }
    finial(part, [x, 2.6, z], 0.12, detail);
    for (const side of [-0.42, 0.42]) {
      part.box('wood', [1.3, 0.06, 0.3], { at: [x, 0.52, z + side], colour: PAINT.pine });
      if (detail < 2) {
        for (const leg of [-0.5, 0.5])
          part.box('metal', [0.06, 0.42, 0.26], {
            at: [x + leg, 0.31, z + side],
            colour: PAINT.iron,
          });
      }
    }
  }
  // Helmets on a rack.
  if (detail < 2) {
    for (let index = 0; index < 8; index++) {
      const x = -5.9 + (index % 4) * 0.38;
      const y = 0.75 + Math.floor(index / 4) * 0.48;
      part.add('gloss', new SphereGeometry(0.15, pick(detail, 12, 8, 6), pick(detail, 8, 6, 4)), {
        at: [x, y, 11.1],
        size: [0.95, 1, 1.1],
        colour: [PAINT.red, PAINT.blue, PAINT.yellow, PAINT.white][(index * 3) % 4] ?? PAINT.red,
      });
      part.add('glass', rounded([0.2, 0.09, 0.06], 0.02, 2), {
        at: [x, y + 0.01, 10.96],
        colour: '#2b3340',
      });
    }
    for (const y of [0.58, 1.06])
      part.box('wood', [1.7, 0.04, 0.36], { at: [-5.35, y, 11.1], colour: PAINT.oak });
    for (const x of [-6.2, -4.5])
      part.box('wood', [0.06, 1.4, 0.36], { at: [x, 0.75, 11.1], colour: PAINT.oak });
  }
}

function circuit(detail: Detail): Part {
  const part = new Part();
  lawn(part, 35.6, 23.6, 0.03, detail);
  road(part, detail);
  barriers(part, detail);
  gantry(part, detail);
  pit(part, detail);
  stand(part, [-9.3, 0, -1.8], detail);
  podium(part, [0.4, 0, -6.4], 0, detail);
  tower(part, [9.4, 0, 1.6], detail);
  for (const [x, z, turn] of [
    [-9.3, -4.6, 0],
    [9.5, -3.2, Math.PI],
    [0.2, 2.8, 0],
    [16.9, 10.9, -2.4],
    [-16.9, -11, 0.8],
  ] as const) {
    mast(part, [x, 0, z], turn, detail);
  }
  for (const [x, z, turn] of [
    [7.9, -1.4, 0.3],
    [8.3, -2.2, 1.2],
    [-1.8, -4.6, 0.1],
    [2.6, -4.7, -0.3],
    [-7.4, 2.6, 0.05],
    [-6.2, 2.7, -0.1],
  ] as const) {
    bale(part, [x, 0.03, z], turn, detail, 1.1);
  }
  for (const [x, z, size] of [
    [-11.4, 2.3, 0.9],
    [-10.4, 2.6, 0.7],
    [10.9, -2.6, 0.85],
    [10.6, -4, 0.7],
    [1.7, -9.6, 1],
    [-1.3, -9.9, 0.9],
    [0.3, -10.4, 1.15],
    [-3.6, 2.5, 0.7],
    [3.9, 2.6, 0.8],
    [17, -10.8, 0.9],
    [-17, 10.6, 0.95],
    [-15.7, 11, 0.7],
    [14.6, 11, 0.8],
  ] as const) {
    bush(part, [x, 0.03, z], size, detail);
  }
  tufts(
    part,
    Array.from({ length: 60 }, (_, index) => {
      const angle = index * 2.4;
      const out = 0.5 + (index % 10) * 0.2;
      const middle = [
        [-9.6, 1.8],
        [9.4, -1],
        [0.2, -7.8],
        [0, 2.6],
      ][index % 4] as [number, number];
      return [
        middle[0] + Math.sin(angle) * out * 1.2,
        middle[1] + Math.cos(angle) * out * 0.42,
      ] as const;
    }),
    0.03,
    detail,
    [PAINT.red, PAINT.white, PAINT.yellow],
  );
  // Boards with arrows show which way the road turns.
  if (detail < 2) {
    for (const [x, z, turn] of [
      [16.9, 1.2, -Math.PI / 2],
      [16.9, -5, -Math.PI / 2],
      [-16.9, -4, Math.PI / 2],
      [-16.9, 1.6, Math.PI / 2],
      [9.6, -11.3, 0],
      [-9.4, -11.3, 0],
    ] as const) {
      const board = new Part();
      board.add('gloss', rounded([2.1, 0.62, 0.06], 0.03, detail), {
        at: [0, 0.95, 0],
        colour: PAINT.yellow,
      });
      for (let arrow = 0; arrow < 3; arrow++) {
        for (const up of [-1, 1]) {
          board.add('gloss', new BoxGeometry(0.3, 0.1, 0.03), {
            at: [0.55 - arrow * 0.55, 0.95 + up * 0.09, 0.04],
            turn: [0, 0, up * 0.75],
            colour: '#1b1c20',
          });
        }
      }
      for (const post of [-0.85, 0.85])
        bar(board, 'metal', [post, 0, -0.04], [post, 1.2, -0.04], 0.03, PAINT.iron, 1);
      part.join(board, { at: [x, 0, z], turn: [0, turn, 0] });
    }
  }
  fenceRound(part, 17.7, 11.7, [-4.5, 4.5], detail);
  archway(part, [-4.5, 0, 11.7], true, detail);
  archway(part, [4.5, 0, 11.7], false, detail);
  return part;
}

interface Look {
  readonly body: string;
  readonly trim: string;
  readonly number: string;
}

/** One kart, with its wheels left out. It faces -Z. */
function kart({ body, trim, number }: Look, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.047, 0.07, 0.14);
  // The frame: a flat floor between two long tubes.
  part.box('metal', [0.62, 0.025, 1.25], { at: [0, 0.075, -0.08], colour: '#5b6068' });
  if (detail < 2) {
    for (const side of [-1, 1]) {
      part.add(
        'metal',
        tube(
          [
            [side * 0.2, 0.1, -0.86],
            [side * 0.32, 0.1, -0.6],
            [side * 0.33, 0.1, 0],
            [side * 0.3, 0.1, 0.5],
            [side * 0.3, 0.14, 0.82],
          ],
          0.022,
          detail,
        ),
        { colour: PAINT.steel },
      );
    }
    for (const [z, y] of [
      [motion.car.wheels[0]?.z ?? 0, 0.14],
      [motion.car.wheels[2]?.z ?? 0, 0.16],
    ] as const) {
      bar(part, 'metal', [-0.44, y, z], [0.44, y, z], 0.02, PAINT.iron, detail);
    }
  }
  // Soft bumpers all round, which fit the shape that the karts bump with.
  const nose = carve(
    0.03,
    blend(
      0.08,
      slab([0, 0.17, -0.8], [0.42, 0.075, 0.1], 0.07),
      egg([0, 0.24, -0.66], [0.2, 0.13, 0.22]),
      limb([0, 0.33, -0.52], [0, 0.42, -0.36], 0.13, 0.1),
    ),
    slab([0, 0.2, -0.28], [0.14, 0.3, 0.12], 0.05),
  );
  part.add(
    'gloss',
    sculpt(nose, [-0.52, 0.06, -0.96], [0.52, 0.6, -0.2], cell, (x, y) =>
      Math.abs(x) < 0.07 || y < 0.12 ? trim : body,
    ),
  );
  for (const side of [-1, 1]) {
    const pod = blend(
      0.05,
      slab([side * 0.46, 0.18, -0.02], [0.115, 0.09, 0.33], 0.07),
      egg([side * 0.46, 0.22, 0.1], [0.11, 0.1, 0.24]),
    );
    part.add(
      'gloss',
      sculpt(
        pod,
        [side * 0.46 - 0.16, 0.06, -0.4],
        [side * 0.46 + 0.16, 0.36, 0.4],
        cell,
        (_, y) => (y < 0.15 ? trim : body),
      ),
    );
  }
  part.add(
    'matte',
    tube(
      [
        [-0.5, 0.2, 0.74],
        [-0.42, 0.2, 0.86],
        [0, 0.2, 0.9],
        [0.42, 0.2, 0.86],
        [0.5, 0.2, 0.74],
      ],
      0.05,
      detail,
    ),
    { colour: RUBBER },
  );
  // A bucket seat.
  const seat = carve(
    0.04,
    blend(
      0.07,
      slab([0, 0.17, 0.2], [0.25, 0.07, 0.24], 0.06),
      limb([0, 0.2, 0.42], [0, 0.6, 0.53], 0.2, 0.17),
      slab([0, 0.42, 0.47], [0.24, 0.24, 0.08], 0.07),
    ),
    slab([0, 0.45, 0.2], [0.19, 0.28, 0.225], 0.08),
  );
  part.add(
    'gloss',
    sculpt(seat, [-0.32, 0.07, -0.1], [0.32, 0.86, 0.75], cell, (_, y) =>
      y > 0.68 ? body : '#26282e',
    ),
  );
  // The engine sits beside the seat, with an exhaust.
  part.add('metal', rounded([0.17, 0.2, 0.26], 0.03, detail), {
    at: [0.36, 0.3, 0.42],
    colour: '#4c5158',
  });
  if (detail === 2) return part;
  for (let fin = 0; fin < 5; fin++) {
    part.box('metal', [0.2, 0.012, 0.2], {
      at: [0.36, 0.41 + fin * 0.028, 0.42],
      colour: PAINT.steel,
    });
  }
  part.add('gloss', new CylinderGeometry(0.05, 0.05, 0.09, 12), {
    at: [0.36, 0.58, 0.42],
    colour: trim,
  });
  part.add(
    'metal',
    tube(
      [
        [0.4, 0.32, 0.55],
        [0.38, 0.33, 0.7],
        [0.2, 0.3, 0.78],
        [-0.12, 0.28, 0.79],
      ],
      0.035,
      detail,
    ),
    { colour: '#b88a4a' },
  );
  part.add('gloss', new CylinderGeometry(0.075, 0.075, 0.2, pick(detail, 14, 8, 6)), {
    at: [-0.34, 0.3, 0.42],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.red,
  });
  // The steering column, pedals and number plates.
  const { y, z } = motion.car.steering;
  bar(part, 'metal', [0, 0.12, -0.55], [0, y - 0.015, z - 0.02], 0.018, PAINT.iron, detail);
  for (const x of [-0.16, 0.16]) {
    part.box('metal', [0.07, 0.11, 0.015], {
      at: [x, 0.17, -0.5],
      turn: [-0.5, 0, 0],
      colour: PAINT.steel,
    });
  }
  part.add('gloss', rounded([0.24, 0.22, 0.02], 0.02, detail), {
    at: [0, 0.4, -0.46],
    turn: [-0.62, 0, 0],
    colour: PAINT.white,
  });
  const plate = new Part();
  letters(plate, number, { at: [0, 0, 0], height: 0.15, colour: '#1b1c20' }, 1);
  part.join(plate, { at: [0, 0.407, -0.472], turn: [-0.62, Math.PI, 0] });
  part.add('gloss', rounded([0.3, 0.2, 0.02], 0.02, detail), {
    at: [0, 0.55, 0.655],
    turn: [-0.25, 0, 0],
    colour: PAINT.white,
  });
  part.join(plate, { at: [0, 0.55, 0.67], turn: [-0.25, 0, 0] });
  // A tall whip with a pennant, so that low karts can be seen.
  bar(part, 'metal', [-0.4, 0.2, 0.8], [-0.42, 1.55, 0.86], 0.008, PAINT.white, detail);
  for (const back of [false, true]) {
    part.add(
      'cloth',
      sheet(
        4,
        1,
        (u, v) => [
          -0.42 + Math.sin(u * 5) * 0.02,
          1.45 + (v - 0.5) * 0.18 * (1 - u),
          0.86 + u * 0.3,
        ],
        back,
      ),
      {
        colour: trim,
      },
    );
  }
  return part;
}

/** A slick tyre on a small wheel. It turns about its X axis. */
function tyreAndWheel(radius: number, wide: number, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 26, 14, 8);
  const profile = [
    [radius * 0.55, -wide / 2],
    [radius * 0.9, -wide / 2],
    [radius, -wide * 0.36],
    [radius, wide * 0.36],
    [radius * 0.9, wide / 2],
    [radius * 0.55, wide / 2],
  ] as const;
  part.add(
    'matte',
    sheet(
      profile.length - 1,
      sides,
      (u, v) => {
        const [out, x] = profile[Math.round(u * (profile.length - 1))] as readonly [number, number];
        return [x, Math.cos(v * Math.PI * 2) * out, Math.sin(v * Math.PI * 2) * out];
      },
      true,
    ),
    { colour: RUBBER },
  );
  part.add('metal', new CylinderGeometry(radius * 0.56, radius * 0.56, wide * 0.7, sides), {
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.steel,
  });
  if (detail === 2) return part;
  // Spokes and a stripe on the tyre, so that it can be seen to turn.
  for (const side of [-1, 1]) {
    for (let spoke = 0; spoke < 5; spoke++) {
      const angle = (spoke / 5) * Math.PI * 2;
      part.box('metal', [0.012, radius * 0.42, 0.026], {
        at: [side * wide * 0.36, Math.cos(angle) * radius * 0.3, Math.sin(angle) * radius * 0.3],
        turn: [angle, 0, 0],
        colour: PAINT.iron,
      });
    }
    for (const angle of [0, Math.PI]) {
      part.box('matte', [0.006, radius * 0.16, radius * 0.5], {
        at: [side * wide * 0.5, Math.cos(angle) * radius * 0.75, Math.sin(angle) * radius * 0.75],
        turn: [angle, 0, 0],
        colour: PAINT.white,
      });
    }
  }
  return part;
}

function steeringWheel(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    new TorusGeometry(0.13, 0.017, pick(detail, 8, 5, 4), pick(detail, 26, 14, 8)),
    {
      size: [1.1, 0.92, 1],
      colour: '#222327',
    },
  );
  part.add('gloss', new CylinderGeometry(0.04, 0.04, 0.03, pick(detail, 12, 8, 5)), {
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.red,
  });
  part.box('metal', [0.25, 0.026, 0.012], { colour: PAINT.steel });
  part.box('metal', [0.026, 0.12, 0.012], { at: [0, -0.06, 0], colour: PAINT.steel });
  return part;
}

const LOOKS: readonly Look[] = [
  { body: PAINT.red, trim: PAINT.white, number: '1' },
  { body: PAINT.blue, trim: PAINT.yellow, number: '2' },
  { body: PAINT.yellow, trim: '#22242a', number: '3' },
  { body: '#2f9a63', trim: PAINT.white, number: '4' },
];

export default {
  build: (detail) => ({
    static: circuit(detail),
    'front-wheel': tyreAndWheel(0.14, 0.15, detail),
    'back-wheel': tyreAndWheel(0.16, 0.2, detail),
    'steering-wheel': steeringWheel(detail),
    ...Object.fromEntries(LOOKS.map((look, index) => [`car-${index}`, kart(look, detail)])),
  }),
  shading: 0.6,
} satisfies ModelSource;
