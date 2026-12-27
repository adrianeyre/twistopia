import { cutout } from '../kit/buildings.ts';
import { cowl, runningGear, star } from '../kit/coaster.ts';
import type { CarLook, Point } from '../kit/coaster.ts';
import { drum, globe, hoop, lined } from '../kit/coasters.ts';
import { bar, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [VIOLET, NIGHT, GOLD, FIRE, CREAM] = ['#5b3fc4', '#241b5a', '#f2b93b', '#ff8a3a', '#fff1c4'];
const LOOK: CarLook = {
  style: 'launched',
  frame: '#1a1440',
  wheel: GOLD,
  seat: NIGHT,
  padding: '#7f6be0',
  bar: GOLD,
  holds: 'shoulder',
  floor: 0.74,
};

/** A round pod the colour of dusk, with stars down both sides. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  part.add(
    'gloss',
    cowl(
      [
        [-1.52, 0.74, 0.14, 1.24],
        [-0.9, 0.9, 0.06, 1.34],
        [0, 0.93, 0.04, 1.36],
        [0.9, 0.9, 0.06, 1.34],
        [1.52, 0.74, 0.14, 1.24],
      ],
      detail,
      2.5,
      { from: 0.468, to: 1.032 },
    ),
    { colour: lined((_x, y) => (y > 0.62 ? VIOLET : y > 0.54 ? GOLD : NIGHT), NIGHT) },
  );
  for (const z of [-1.4, 0.16, 1.4]) {
    part.add('gloss', rounded([1.5, 0.54, 0.08], 0.035, detail), {
      at: [0, 0.5, z],
      colour: VIOLET,
    });
  }
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add(
      'gold',
      tube(
        [
          [side * 0.74, 0.84, -1.5],
          [side * 0.89, 0.86, -0.8],
          [side * 0.92, 0.87, 0],
          [side * 0.89, 0.86, 0.8],
          [side * 0.74, 0.84, 1.5],
        ],
        0.035,
        detail,
      ),
      { colour: GOLD },
    );
    for (const [z, size, lit] of [
      [-0.95, 0.12, false],
      [-0.42, 0.17, true],
      [0.2, 0.12, false],
      [0.72, 0.15, true],
      [1.16, 0.09, false],
    ] as const) {
      part.add(lit ? 'glow' : 'gold', cutout(star(5, size, size * 0.42), 0.03, detail), {
        at: [side * (0.93 - Math.abs(z) ** 3 * 0.075), 0.36, z],
        turn: [0, (side * Math.PI) / 2, 0],
        colour: lit ? CREAM : GOLD,
      });
    }
  }
  return part;
}

/** A new star, held in the claws that pull the slingshot back. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-2.08, 0.42, 0.3, 0.84],
        [-1.85, 0.62, 0.16, 0.96],
        [-1.5, 0.78, 0.1, 1.0],
      ],
      detail,
      2.2,
    ),
    { colour: (_x, y) => (y > 0.62 ? VIOLET : y > 0.54 ? GOLD : NIGHT) },
  );
  part.add('gold', hoop(0.42, 0.06, detail), { at: [0, 0.57, -2.06], colour: GOLD });
  part.add('bulb', globe(detail, 26), { at: [0, 0.57, -2.3], size: 0.3, colour: '#ffe28a' });
  for (let claw = 0; claw < 5; claw++) {
    const angle = Math.PI / 2 + (claw / 5) * Math.PI * 2;
    const at = (out: number, z: number): Point => [
      Math.cos(angle) * out,
      0.57 + Math.sin(angle) * out,
      z,
    ];
    part.add(
      'gold',
      tube([at(0.42, -2.04), at(0.46, -2.28), at(0.3, -2.58), at(0.1, -2.72)], 0.045, detail),
      {
        colour: GOLD,
      },
    );
    if (detail < 2) {
      part.add('glow', cutout(star(4, 0.11, 0.035), 0.03, detail), {
        at: at(0.36, -2.52),
        turn: [0, Math.PI, 0],
        colour: CREAM,
      });
    }
  }
  return part;
}

/** Tongues of light stream out behind. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [1.48, 0.76, 0.12, 0.98],
        [1.75, 0.62, 0.2, 0.92],
        [1.95, 0.46, 0.3, 0.84],
      ],
      detail,
      2.3,
    ),
    { colour: VIOLET },
  );
  drum(part, 'gold', [0, 0.57, 1.97], 0.36, 0.12, GOLD, detail, 0.42);
  drum(part, 'glow', [0, 0.57, 2.02], 0.31, 0.06, '#ffd36b', detail);
  const flames = pick(detail, 9, 6, 3);
  for (let flame = 0; flame < flames; flame++) {
    const angle = (flame / flames) * Math.PI * 2;
    const long = flame % 2 ? 0.42 : 0.72;
    const out = flame === 0 ? 0 : 0.2;
    part.add(
      'glow',
      cowl(
        [
          [2.0, 0.085, -0.085, 0.085],
          [2.0 + long * 0.45, 0.075, -0.075, 0.075],
          [2.0 + long, 0.006, -0.006, 0.006],
        ],
        detail === 0 ? 1 : 2,
        2,
      ),
      {
        at: [Math.cos(angle) * out, 0.57 + Math.sin(angle) * out, 0],
        colour: flame % 2 ? FIRE : CREAM,
      },
    );
  }
  if (detail < 2) {
    for (const side of [-1, 1]) {
      bar(part, 'gold', [side * 0.6, 0.7, 1.5], [side * 0.86, 0.98, 1.95], 0.035, GOLD, detail);
      part.add('glow', cutout(star(5, 0.14, 0.055), 0.04, detail), {
        at: [side * 0.88, 1.0, 1.96],
        colour: CREAM,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.5,
} satisfies ModelSource;
