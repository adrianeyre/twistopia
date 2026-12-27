import { CylinderGeometry, TorusGeometry } from 'three';
import { EAVES, LEFT, LENGTH, POST_X, RIGHT, TOP, bays, block, platform } from '../kit/coaster.ts';
import { bar, bulb, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { TOY, letterBlock, plainBlock, toyTop } from '../kit/toys.ts';

/** A shelf in a toy shop. Building blocks hold it up, and tops spin along it. */
const { red: RED, blue: BLUE, yellow: YELLOW, green: GREEN, cream: CREAM, wood: WOOD } = TOY;
const COLOURS = [RED, BLUE, YELLOW, GREEN] as const;
const [FROM, TO] = [LEFT - 0.45, RIGHT + 0.65];
const SHELF = EAVES + 0.5;

/** A post made of blocks, cylinders and balls, no two the same. */
function post(part: Part, x: number, z: number, index: number, detail: Detail): void {
  const colour = (step: number) => COLOURS[(index + step) % 4] as string;
  const sides = pick(detail, 22, 12, 7);
  plainBlock(part, [0.27, 0.42, 0.27], [x, 0.26, z], colour(0), detail);
  part.add('gloss', new CylinderGeometry(0.13, 0.13, 1.1, sides), {
    at: [x, 1.0, z],
    colour: CREAM,
  });
  part.add('gloss', blob(detail, 16), { at: [x, 1.66, z], size: 0.19, colour: colour(1) });
  part.add('gloss', new CylinderGeometry(0.13, 0.13, 0.8, sides), {
    at: [x, 2.15, z],
    colour: colour(2),
  });
  plainBlock(part, [0.34, 0.34, 0.34], [x, 2.7, z], colour(3), detail, [0, 0.3, 0]);
  part.add('gloss', new CylinderGeometry(0.13, 0.13, 0.9, sides), {
    at: [x, 3.3, z],
    colour: CREAM,
  });
  part.add(
    'gloss',
    lathe(
      [
        [0.14, 0],
        [0.18, 0.2],
        [0.3, 0.42],
        [0.3, 0.5],
      ],
      sides,
    ),
    { at: [x, SHELF - 0.78, z], colour: colour(1) },
  );
}

/** Wooden beads on wires, for counting the trains. */
function abacus(part: Part, detail: Detail): void {
  block(part, 'wood', [0.18, 0.12, LENGTH - 0.7], [LEFT, 0.2, -LENGTH / 2], WOOD, detail);
  block(part, 'wood', [0.18, 0.12, LENGTH - 0.7], [LEFT, 0.95, -LENGTH / 2], WOOD, detail);
  const places = bays(6);
  places.slice(1).forEach((end, bay) => {
    const start = places[bay] as number;
    [0.4, 0.58, 0.76].forEach((y, row) => {
      bar(part, 'metal', [LEFT, y, start], [LEFT, y, end], 0.012, '#aab3bd', detail);
      const beads = pick(detail, 9, 9, 3);
      for (let bead = 0; bead < beads; bead++) {
        // Some have been pushed to one end, and some to the other.
        const isFar = bead > (bay * 2 + row * 3) % beads;
        const share = (bead + 0.8) * 0.068 + (isFar ? 0.31 : 0.0);
        part.add('gloss', blob(detail === 0 ? 1 : 2, 12), {
          at: [LEFT, y, start + (end - start) * (detail === 2 ? (bead + 0.5) / 3 : share)],
          size: [0.085, 0.085, detail === 2 ? 0.3 : 0.075],
          colour: COLOURS[(row + bay + (isFar ? 2 : 0)) % 4] as string,
        });
      }
    });
  });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#c9b48e',
      floor: 'boards',
      deck: '#e0b878',
      skirt: GREEN,
      skirtMaterial: 'gloss',
      line: RED,
      step: '#c9985c',
      desk: RED,
    },
    detail,
  );
  for (const [index, z] of bays(6).entries()) {
    for (const [side, x] of POST_X.entries()) post(part, x, z, index + side * 2, detail);
  }
  // The shelf is a row of planks, painted in turn, between two long rails.
  const planks = 18;
  for (let index = 0; index < planks; index++) {
    const long = (LENGTH + 0.7) / planks;
    part.add('wood', rounded([TO - FROM - 0.1, 0.16, long - 0.02], 0.03, detail), {
      at: [(TO + FROM) / 2, SHELF, 0.35 - (index + 0.5) * long],
      colour: COLOURS[index % 4] as string,
      vary: 0.05,
    });
  }
  for (const x of [FROM, TO]) {
    block(part, 'wood', [0.2, 0.42, LENGTH + 0.9], [x, SHELF, -LENGTH / 2], WOOD, detail);
  }
  if (detail < 2) {
    for (let light = 0; light < 34; light++) {
      bulb(part, [TO + 0.12, SHELF - 0.08, -0.2 - light * 0.533], 0.05, detail);
    }
  }
  // The name is spelt out in blocks that stand at the front of the shelf.
  const name = 'TOP SPINNER';
  const size = 0.98;
  [...name].forEach((letter, index) => {
    if (letter === ' ') return;
    const z = -LENGTH / 2 + ((name.length - 1) / 2 - index) * (size + 0.09);
    letterBlock(
      part,
      `${letter}   `,
      [COLOURS[index % 4] as string, COLOURS[(index + 1) % 4] as string],
      {
        at: [TO - 0.55, SHELF + 0.07, z],
        turn: [0, Math.PI / 2 + 0.09 * Math.sin(index * 2.2), 0],
        size,
      },
      detail === 0 ? 1 : 2,
    );
  });
  // Tops spin behind the name, each at its own angle.
  for (const [index, [x, z, tall, lean]] of (
    [
      [1.2, -2.0, 2.5, 0.12],
      [0.2, -5.6, 2.0, -0.16],
      [1.3, -9.2, 3.2, 0.08],
      [0.2, -12.6, 2.1, 0.17],
      [1.3, -16.0, 2.5, -0.13],
    ] as const
  ).entries()) {
    const [a, b, c] = [0, 1, 2].map((step) => COLOURS[(index + step) % 4] as string);
    toyTop(
      part,
      [a as string, b as string, c as string],
      { at: [x, SHELF + 0.08, z], turn: [lean, 0, lean * 0.8], size: tall },
      detail,
    );
  }
  abacus(part, detail);
  if (detail === 2) return part;
  // Toys wait on the platform.
  for (const [z, letters, turn, colour] of [
    [-1.4, 'ACE', -0.3, RED],
    [-7.3, 'TOY', 0.25, BLUE],
    [-16.8, 'ONE', -0.2, YELLOW],
  ] as const) {
    letterBlock(
      part,
      letters,
      [colour, GREEN],
      { at: [3.9, TOP, z], turn: [0, -Math.PI / 2 + turn, 0], size: 0.56 },
      detail,
    );
  }
  part.add('gloss', blob(detail, 24), { at: [3.88, TOP + 0.33, -10.9], size: 0.33, colour: RED });
  for (const turn of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
    part.add('gloss', new TorusGeometry(0.328, 0.022, 6, 32), {
      at: [3.88, TOP + 0.33, -10.9],
      turn: [0.4, turn, 0],
      colour: CREAM,
    });
  }
  toyTop(
    part,
    [YELLOW, BLUE, RED],
    { at: [3.9, TOP + 0.02, -2.15], turn: [0, 0, 0.42], size: 0.72 },
    detail,
  );
  for (let index = 0; index < 6; index++) {
    // Lamps with the shape of small tops.
    const z = -1.7 - index * 2.92;
    bar(part, 'cloth', [2.6, EAVES + 0.1, z], [2.6, SHELF, z], 0.015, CREAM, detail);
    part.add(
      'gloss',
      lathe(
        [
          [0.3, 0],
          [0.26, 0.1],
          [0.08, 0.22],
          [0, 0.24],
        ],
        24,
      ),
      { at: [2.6, EAVES - 0.1, z], colour: COLOURS[index % 4] as string },
    );
    bulb(part, [2.6, EAVES - 0.13, z], 0.13, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.45,
} satisfies ModelSource;
