import { block, cowl, headlights, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [INK, GOLD, RED, LIT] = ['#20222e', '#e0a93c', '#a8322a', '#ffd98a'];
const LOOK: CarLook = {
  style: 'steel',
  frame: '#17181f',
  wheel: RED,
  seat: '#5d1f1c',
  padding: '#8c342c',
  bar: GOLD,
  holds: 'shoulder',
  floor: 0.7,
};

/** A long black limousine with stepped gold lines and lit windows. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      edge: [
        [-1.36, 0.92],
        [-1.0, 0.92],
        [-0.55, 0.78],
        [0.1, 0.78],
        [0.4, 0.86],
        [0.9, 0.9],
        [1.36, 0.96],
      ],
      bottom: [
        [-1.36, 0.12],
        [1.36, 0.12],
      ],
      half: 0.8,
      colour: INK,
      trim: GOLD,
    },
    detail,
  );
  for (const z of [-1.32, 1.32]) {
    part.add('gloss', rounded([1.54, 0.74, 0.08], 0.03, detail), { at: [0, 0.52, z], colour: INK });
  }
  for (const side of [-1, 1]) {
    // A row of towers in gold, each a different height, with light in the windows.
    const heights = [0.2, 0.34, 0.26, 0.46, 0.3, 0.52, 0.36, 0.22, 0.4, 0.28];
    heights.forEach((tall, index) => {
      const z = -1.18 + index * 0.262;
      const high = Math.min(tall, 0.5);
      block(part, 'gold', [0.02, high, 0.2], [side * 0.838, 0.18 + high / 2, z], GOLD, detail);
      if (detail === 2) return;
      const floors = Math.floor(high / 0.085);
      for (let floor = 0; floor < floors; floor++) {
        for (const shift of [-0.045, 0.045]) {
          if ((index * 7 + floor * 3 + (shift > 0 ? 1 : 0)) % 4 === 0) continue;
          part.box('glow', [0.012, 0.04, 0.045], {
            at: [side * 0.852, 0.235 + floor * 0.085, z + shift],
            colour: LIT,
          });
        }
      }
    });
    for (const y of [0.14, 0.17]) {
      if (detail < 2) block(part, 'gold', [0.03, 0.014, 2.68], [side * 0.84, y, 0], GOLD, detail);
    }
  }
  return part;
}

/** The top of a skyscraper, laid on its side to point the way. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-1.95, 0.58, 0.14, 0.72],
        [-1.7, 0.72, 0.1, 0.84],
        [-1.34, 0.8, 0.1, 0.94],
      ],
      detail,
      4,
    ),
    { colour: INK },
  );
  // Arches of gold, one inside another, each further forward than the last.
  const layers = pick(detail, 5, 5, 3);
  for (let layer = 0; layer < layers; layer++) {
    const size = 1 - layer * 0.17;
    const arch = polygon(
      Array.from({ length: 15 }, (_, index): [number, number] => {
        const angle = Math.PI * (index / 14);
        return [Math.cos(angle) * 0.6 * size, Math.sin(angle) ** 0.8 * 0.66 * size];
      }),
    );
    part.add(layer % 2 ? 'gloss' : 'gold', cutout(arch, 0.12, detail), {
      at: [0, 0.14, -2.02 - layer * 0.09],
      colour: layer % 2 ? INK : GOLD,
    });
  }
  for (let ray = 0; ray < pick(detail, 7, 7, 0); ray++) {
    const angle = Math.PI * ((ray + 1) / 8);
    part.add(
      'glow',
      cutout(
        polygon([
          [-0.035, 0],
          [0.035, 0],
          [0, 0.1],
        ]),
        0.03,
        detail,
      ),
      {
        at: [Math.cos(angle) * 0.44, 0.14 + Math.sin(angle) * 0.47, -2.07],
        turn: [0, 0, angle - Math.PI / 2],
        colour: LIT,
      },
    );
  }
  headlights(part, [0.62, 0.36, -1.98], 0.1, detail);
  part.add(
    'gold',
    cowl(
      [
        [-2.72, 0.004, 0.24, 0.25],
        [-2.35, 0.035, 0.2, 0.28],
      ],
      detail,
      2,
    ),
    {
      colour: GOLD,
    },
  );
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail) }),
  shading: 0.55,
} satisfies ModelSource;
