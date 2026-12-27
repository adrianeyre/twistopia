import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { bar, beam, lathe, planks, rounded, tube } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { spread } from '../kit/plants.ts';

/**
 * A timber deck with racks of mortar tubes, a row of rockets on a rail, crates of shells, and the
 * firing desk behind a low blast wall. Everything points straight up, away from the paths.
 */

type Point = [number, number, number];
const [OAK, PINE, DARK] = ['#8a5f38', '#c79a62', '#4d3622'];
const STRIPES = ['#d2352b', '#2f73c4', '#f2c230', '#2f8f55', '#7d4bb3'];
const PAPER = '#f6ecd6';

function deck(part: Part, detail: Detail): void {
  planks(part, [0, 0.2, 0], [5.3, 5.3], PINE, detail);
  for (const x of [-2.4, 0, 2.4]) beam(part, [x, 0.08, -2.6], [x, 0.08, 2.6], 0.16, DARK);
  if (detail === 2) return;
  // A painted edge, so that nobody trips over it.
  for (const side of [-1, 1]) {
    for (let index = 0; index < 13; index++) {
      const along = (index - 6) * 0.41;
      const colour = index % 2 ? '#2a2723' : '#f2c230';
      part.box('gloss', [0.4, 0.09, 0.05], { at: [along, 0.18, side * 2.67], colour });
      part.box('gloss', [0.05, 0.09, 0.4], { at: [side * 2.67, 0.18, along], colour });
    }
  }
}

/** One cardboard tube with a coloured band and a dark mouth. */
function mortar(
  part: Part,
  [x, y, z]: Point,
  wide: number,
  tall: number,
  colour: string,
  detail: Detail,
) {
  const sides = pick(detail, 16, 9, 6);
  part.add(
    'matte',
    lathe(
      [
        [wide, 0],
        [wide, tall],
        [wide * 0.78, tall],
        [wide * 0.74, tall - 0.18],
        [0, tall - 0.18],
      ],
      sides,
    ),
    {
      at: [x, y, z],
      colour: (_x, py) => (py < y + tall - 0.1 && py > y + tall - 0.19 ? '#1b1715' : PAPER),
    },
  );
  part.add('gloss', new CylinderGeometry(wide * 1.03, wide * 1.03, tall * 0.42, sides, 1, true), {
    at: [x, y + tall * 0.42, z],
    colour,
  });
  if (detail < 2) {
    part.add('gold', new TorusGeometry(wide, 0.012, 5, sides), {
      at: [x, y + tall, z],
      turn: [Math.PI / 2, 0, 0],
      colour: '#d9a441',
    });
  }
}

/** A long crate full of tubes, held together by iron straps. */
function rack(
  part: Part,
  z: number,
  tubes: number,
  wide: number,
  tall: number,
  detail: Detail,
): void {
  const long = tubes * wide * 2.55;
  const deep = wide * 2.6;
  for (const side of [-1, 1]) {
    for (const y of [0.42, 0.72]) {
      part.add('wood', rounded([long + 0.16, 0.17, 0.05], 0.012, detail), {
        at: [0, y, z + side * (deep / 2)],
        colour: OAK,
        vary: 0.1,
      });
    }
    part.box('wood', [0.07, 0.72, deep + 0.1], {
      at: [side * (long / 2 + 0.05), 0.56, z],
      colour: DARK,
    });
    // Feet that stop it from tipping over.
    bar(
      part,
      'metal',
      [side * (long / 2 + 0.05), 0.84, z],
      [side * (long / 2 + 0.05), 0.22, z - 0.52],
      0.025,
      '#53595e',
      detail,
    );
  }
  for (let index = 0; index < tubes; index++) {
    const x = (index - (tubes - 1) / 2) * wide * 2.55;
    mortar(part, [x, 0.24, z], wide, tall, STRIPES[index % STRIPES.length] as string, detail);
  }
}

/** A paper rocket with a pointed cap, on a stick. */
function rocket(detail: Detail, colour: string): Part {
  const part = new Part();
  const sides = pick(detail, 14, 8, 5);
  bar(part, 'wood', [0.07, -0.95, 0], [0.07, 0.3, 0], 0.014, PINE, detail);
  part.add('gloss', new CylinderGeometry(0.06, 0.06, 0.42, sides), { at: [0, 0.1, 0], colour });
  part.add(
    'gloss',
    lathe(
      [
        [0.085, 0],
        [0.05, 0.08],
        [0, 0.21],
      ],
      sides,
    ),
    { at: [0, 0.31, 0], colour: '#f2c230' },
  );
  if (detail === 2) return part;
  for (const y of [-0.02, 0.2]) {
    part.add('gloss', new CylinderGeometry(0.0625, 0.0625, 0.05, sides), {
      at: [0, y, 0],
      colour: PAPER,
    });
  }
  part.add(
    'cloth',
    tube(
      [
        [0, -0.11, 0],
        [0.02, -0.19, 0.03],
        [-0.01, -0.27, 0.05],
      ],
      0.007,
      2,
    ),
    { colour: '#efe6d2' },
  );
  return part;
}

function rockets(part: Part, detail: Detail): void {
  const z = -1.75;
  for (const x of [-2.2, 2.2]) beam(part, [x, 0.2, z], [x, 1.62, z], 0.12, OAK);
  for (const y of [0.72, 1.32]) {
    part.add('wood', rounded([4.66, 0.1, 0.09], 0.018, detail), { at: [0, y, z], colour: OAK });
  }
  const count = pick(detail, 11, 11, 7);
  const kinds = STRIPES.map((colour) => rocket(detail, colour));
  for (let index = 0; index < count; index++) {
    part.join(kinds[index % kinds.length] as Part, {
      at: [((index + 0.5) / count - 0.5) * 4.2, 1.52 + (index % 2) * 0.09, z + 0.12],
      turn: [0, index * 1.3, 0],
    });
  }
}

/** Crates of shells with fuses, one of them open. */
function crates(part: Part, detail: Detail): void {
  const crate = (at: Point, size: Point, turn: number) => {
    const box = new Part();
    const [w, h, d] = size;
    const slats = detail === 2 ? 1 : 3;
    for (let slat = 0; slat < slats; slat++) {
      const y = ((slat + 0.5) / slats) * h;
      const high = h / slats - 0.02;
      for (const side of [-1, 1]) {
        box.box('wood', [w, high, 0.035], { at: [0, y, side * (d / 2)], colour: PINE, vary: 0.14 });
        box.box('wood', [0.035, high, d], { at: [side * (w / 2), y, 0], colour: PINE, vary: 0.14 });
      }
    }
    box.box('wood', [w - 0.03, 0.03, d - 0.03], { at: [0, 0.03, 0], colour: OAK });
    part.join(box, { at, turn: [0, turn, 0] });
  };
  crate([1.72, 0.22, 1.55], [1.0, 0.52, 0.8], 0.25);
  crate([-1.75, 0.22, 1.7], [0.9, 0.5, 0.72], -0.18);
  if (detail === 2) return;
  for (let index = 0; index < 9; index++) {
    const [column, row] = [index % 3, Math.floor(index / 3)];
    const at: Point = [
      1.72 + (column - 1) * 0.27 + (row - 1) * 0.06,
      0.6 + random() * 0.05,
      1.55 + (row - 1) * 0.21 - (column - 1) * 0.06,
    ];
    part.add('gloss', new SphereGeometry(0.12, pick(detail, 14, 8, 0), pick(detail, 10, 6, 0)), {
      at,
      colour: STRIPES[index % STRIPES.length] as string,
    });
    part.add(
      'cloth',
      tube(
        [
          [at[0], at[1] + 0.11, at[2]],
          [at[0] + 0.03, at[1] + 0.19, at[2] + 0.02],
          [at[0] + spread(-0.05, 0.09), at[1] + 0.23, at[2] + 0.05],
        ],
        0.008,
        2,
      ),
      { colour: '#efe6d2' },
    );
  }
}

/** The desk that sets everything off: switches, lights and a big red button. */
function desk(part: Part, detail: Detail): void {
  part.add('metal', rounded([1.1, 0.62, 0.42], 0.04, detail), {
    at: [0, 0.54, 2.05],
    colour: '#3b4a57',
  });
  const top = new Part();
  top.add('metal', rounded([1.16, 0.07, 0.56], 0.03, detail), { colour: '#53636f' });
  if (detail < 2) {
    for (let index = 0; index < 8; index++) {
      const x = -0.42 + index * 0.09;
      top.add('metal', new CylinderGeometry(0.012, 0.016, 0.07, 8), {
        at: [x, 0.06, -0.08],
        turn: [index % 3 ? 0.4 : -0.4, 0, 0],
        colour: '#d8dcdf',
      });
      top.add('bulb', new SphereGeometry(0.02, 8, 6), {
        at: [x, 0.04, 0.1],
        colour: '#fff0c9',
      });
    }
    top.add('metal', new CylinderGeometry(0.1, 0.11, 0.04, 18), {
      at: [0.42, 0.045, 0],
      colour: '#f2c230',
    });
    top.add('gloss', new CylinderGeometry(0.075, 0.075, 0.07, 18), {
      at: [0.42, 0.08, 0],
      colour: '#d2352b',
    });
  }
  part.join(top, { at: [0, 0.88, 2.05], turn: [0.28, 0, 0] });
  if (detail === 2) return;
  // Cables from the desk to each rack.
  for (const [index, z] of [1.0, 0.05, -0.85].entries()) {
    const x = -0.34 + index * 0.34;
    part.add(
      'matte',
      tube(
        [
          [x, 0.3, 1.86],
          [x - 0.1, 0.225, 1.6],
          [x + 0.12, 0.225, z + 0.55],
          [x, 0.26, z + 0.3],
        ],
        0.018,
        detail,
      ),
      { colour: ['#1f1f22', '#7a2320', '#1f1f22'][index] as string },
    );
  }
}

function battery(detail: Detail): Part {
  const part = new Part();
  deck(part, detail);
  rack(part, 0.95, 9, 0.13, 0.95, detail);
  rack(part, 0.0, 7, 0.17, 1.12, detail);
  rack(part, -0.92, 5, 0.23, 1.3, detail);
  rockets(part, detail);
  crates(part, detail);
  desk(part, detail);
  return part;
}

export default {
  build: (detail) => ({ static: battery(detail) }),
  shading: 0.5,
} satisfies ModelSource;
