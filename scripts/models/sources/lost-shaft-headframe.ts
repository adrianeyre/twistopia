import { block } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { creeper, hoop, mushrooms, wire } from '../kit/coasters.ts';
import { bar, beam, lantern } from '../kit/fairground.ts';
import { fern, rock } from '../kit/landscape.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/**
 * The tower that once lowered miners down the shaft. The old lift still climbs through it along -Z,
 * from 1 m up to 5 m, so nothing crosses the middle below 8.6 m.
 */
const [GREY, DARK, PALE, RUST, TEAL] = ['#8f8263', '#5f5542', '#a89a76', '#8f5638', '#5f7f78'];
const [KNEE, HEAD] = [8.7, 13];

/** Where a leg is at a height. It stands straight as far as the knee, and then leans in. */
const leg = (sideX: number, sideZ: number, y: number): Point => {
  const lean = Math.max(0, (y - KNEE) / (HEAD - KNEE));
  return [sideX * (2.75 - lean * 1.15), y, sideZ * (2.75 - lean * 1.0)];
};

/** A spoked wheel in an upright plane, with a groove for the cable. */
function wheel(part: Part, at: Point, radius: number, detail: Detail): void {
  const whole = new Part();
  whole.add('metal', hoop(radius, 0.1, detail, 44), { colour: RUST });
  whole.add('metal', hoop(radius - 0.13, 0.05, detail, 40), { colour: DARK });
  const spokes = pick(detail, 8, 8, 4);
  for (let spoke = 0; spoke < spokes; spoke++) {
    const angle = (spoke / spokes) * Math.PI * 2 + 0.2;
    // One spoke has rusted through.
    const long = spoke === 3 ? radius * 0.5 : radius - 0.1;
    bar(
      whole,
      'metal',
      [0, 0, 0],
      [Math.cos(angle) * long, Math.sin(angle) * long, 0],
      0.05,
      RUST,
      detail,
    );
  }
  bar(whole, 'metal', [0, 0, -0.28], [0, 0, 0.28], 0.17, DARK, detail);
  part.join(whole, { at, turn: [0, Math.PI / 2, 0] });
}

function build(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [7.7, 0.1, 7.7], { at: [0, 0.01, 0], colour: '#6b6655' }, 2);
  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) {
      const foot = leg(sideX, sideZ, 0);
      beam(part, foot, leg(sideX, sideZ, KNEE), 0.36, DARK);
      beam(part, leg(sideX, sideZ, KNEE - 0.05), leg(sideX, sideZ, HEAD), 0.32, DARK);
      block(part, 'matte', [0.8, 0.5, 0.8], [foot[0], 0.25, foot[2]], '#8a8678', detail);
      // Raking props hold the tower against the pull of the cable.
      beam(part, [sideX * 3.45, 0, sideZ * 3.6], leg(sideX, sideZ, 6.6), 0.24, GREY);
    }
    // The two sides are braced. The way through is left open.
    for (const y of [0.9, 3.5, 6.1, KNEE]) {
      beam(part, leg(sideX, -1, y), leg(sideX, 1, y), 0.24, GREY);
    }
    for (const [low, high] of [
      [0.9, 3.5],
      [3.5, 6.1],
      [6.1, KNEE],
    ] as const) {
      const flip = low === 3.5 ? -1 : 1;
      beam(part, leg(sideX, flip, low), leg(sideX, -flip, high), 0.17, GREY);
      if (detail < 2 && low !== 6.1) {
        beam(part, leg(sideX, -flip, low), leg(sideX, flip, high), 0.15, PALE);
      }
    }
    // Broken boards still cling to the outside.
    if (detail < 2) {
      for (const [y, z, long, turn] of [
        [4.1, -0.9, 3.4, 0.03],
        [4.42, -1.3, 2.4, -0.05],
        [4.74, -0.6, 3.9, 0.02],
        [5.06, 0.9, 2.9, 0.08],
        [1.6, 1.2, 2.6, -0.06],
        [1.92, 1.6, 1.8, 0.05],
        [7.2, 0.5, 3.6, 0.04],
        [7.52, 1.1, 2.4, -0.1],
      ] as const) {
        block(part, 'wood', [0.06, 0.28, long], [sideX * 2.98, y, z], y > 5 ? PALE : GREY, detail, [
          turn,
          0,
          0,
        ]);
      }
    }
  }
  for (const sideZ of [-1, 1]) {
    for (const y of [KNEE, 10.9]) {
      beam(part, leg(-1, sideZ, y), leg(1, sideZ, y), 0.26, GREY);
    }
    beam(part, leg(-1, sideZ, KNEE), leg(1, sideZ, 10.9), 0.16, PALE);
    beam(part, leg(1, sideZ, KNEE), leg(-1, sideZ, 10.9), 0.16, PALE);
    beam(part, leg(-sideZ, sideZ, 10.9), leg(sideZ, sideZ, HEAD), 0.16, PALE);
    // The sign has lost a nail.
    const sign = new Part();
    block(sign, 'wood', [2.9, 0.74, 0.1], [0, 0, 0], DARK, detail);
    sign.join(
      lettering(
        'LOST SHAFT',
        { high: 0.32, deep: 0.05, stroke: 0.19, colour: '#a8f0d8', material: 'glow' },
        detail,
      ),
      { at: [0, -0.16, 0.05] },
    );
    part.join(sign, {
      at: [0, 9.5, sideZ * 2.86],
      turn: [0, sideZ > 0 ? 0 : Math.PI, 0.13],
    });
  }
  // The head of the tower: a platform, two wheels and what is left of a roof.
  part.box('wood', [3.9, 0.16, 4.2], { at: [0, HEAD + 0.05, 0], colour: GREY, vary: 0.1 }, 0.6);
  for (const x of [-0.8, 0.8]) {
    wheel(part, [x, HEAD + 1.3, 0], 1.12, detail);
    for (const reach of [-0.32, 0.32]) {
      for (const z of [-0.7, 0.7]) {
        beam(part, [x + reach, HEAD + 0.1, z], [x + reach, HEAD + 1.32, 0], 0.13, DARK);
      }
    }
  }
  // One cable is still tight, down to its winch. The other has snapped.
  bar(part, 'metal', [0.8, HEAD + 1.1, 1.18], [3.35, 0.75, 3.3], 0.04, '#3a3730', detail);
  part.add(
    'metal',
    wire(
      [
        [-0.8, HEAD + 1.2, 1.16],
        [-1.3, 12.4, 2.3],
        [-2.2, 10.6, 3.2],
        [-3.0, 8.9, 3.45],
        [-3.3, 7.5, 3.4],
        [-3.1, 6.7, 3.6],
        [-3.4, 6.3, 3.4],
        [-3.45, 6.7, 3.2],
      ],
      0.045,
      detail,
    ),
    { colour: '#3a3730' },
  );
  bar(part, 'metal', [3.0, 0.65, 3.3], [3.7, 0.65, 3.3], 0.3, RUST, detail);
  for (const x of [2.98, 3.72]) {
    bar(part, 'metal', [x - 0.03, 0.65, 3.3], [x + 0.03, 0.65, 3.3], 0.46, TEAL, detail);
  }
  if (detail === 2) return part;
  for (const [x, y, z] of [
    [-3.2, 6.0, 0],
    [3.2, 6.0, 0],
    [-3.2, 3.4, 1.4],
    [3.2, 3.4, -1.4],
  ] as const) {
    lantern(part, [x, y - 0.42, z], 0.5, detail);
    bar(part, 'metal', [x, y - 0.15, z], [x, y + 0.12, z], 0.025, RUST, detail);
    bar(part, 'metal', [x, y + 0.12, z], [Math.sign(x) * 2.8, y + 0.12, z], 0.025, RUST, detail);
  }
  for (const [x, y, z, size] of [
    [-3.3, 0.05, 1.2, 0.9],
    [3.2, 0.05, -0.8, 1.1],
    [-3.3, 0.05, -1.8, 0.7],
    [3.35, 0.05, 1.5, 0.6],
    [-1.4, HEAD + 0.13, 1.6, 0.5],
    [1.5, HEAD + 0.13, -1.5, 0.6],
    [2.75, KNEE + 0.12, 1.4, 0.45],
    [-2.75, KNEE + 0.12, -1.2, 0.5],
  ] as const) {
    mushrooms(part, [x, y, z], size, detail);
  }
  for (const [x, z] of [
    [-3.4, 0.2],
    [3.4, 0.4],
    [3.3, -2.2],
    [-3.3, 2.3],
  ] as const) {
    fern(part, [x, 0.05, z], 0.75, detail);
  }
  rock(part, [-3.3, 0.1, -0.7], 0.4, detail, ['#6b6a5e', '#86846f']);
  rock(part, [3.4, 0.1, -3.0], 0.35, detail, ['#6b6a5e', '#86846f']);
  // Creepers climb two of the legs.
  for (const [sideX, sideZ, top] of [
    [-1, -1, 7.4],
    [1, 1, 5.2],
    [1, -1, 3.4],
  ] as const) {
    creeper(
      part,
      Array.from({ length: 30 }, (_, index): Point => {
        const y = 0.1 + (index / 29) * top;
        const [x, , z] = leg(sideX, sideZ, y);
        const angle = index * 0.75;
        return [x + Math.cos(angle) * 0.27, y, z + Math.sin(angle) * 0.27];
      }),
      0.24,
      0.09,
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.6,
} satisfies ModelSource;
