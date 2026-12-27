import { block } from '../kit/coaster.ts';
import { lantern, rounded } from '../kit/fairground.ts';
import { fireBowl, guardian, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [STONE, PALE, SHADOW, BRONZE, JADE] = ['#a89068', '#cdb78a', '#6b583e', '#b0803c', '#3fd6b0'];
const BAYS = [-4.2, 0, 4.2];

/** Marks cut in the stone, which nobody can read any more. They are lit from behind. */
const MARKS: readonly (readonly string[])[] = [
  ['.#.', '###', '.#.', '#.#'],
  ['###', '#.#', '.##', '#..'],
  ['#.#', '.#.', '###', '.#.'],
  ['##.', '..#', '.#.', '###'],
];

/** Six stone guardians hold up the roof of the crypt, and the train goes between them. */
function hall(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    // The floor beside the track.
    for (let slab = 0; slab < pick(detail, 6, 6, 1); slab++) {
      const long = 11.8 / pick(detail, 6, 6, 1);
      part.add('matte', rounded([2.1, 0.5, long - 0.04], 0.05, detail), {
        at: [side * 3.4, 0.2 + rough(slab, side) * 0.04, -5.9 + (slab + 0.5) * long],
        colour: slab % 2 ? STONE : '#98815b',
        vary: 0.06,
      });
    }
    for (const z of BAYS) {
      part.join(
        guardian({ body: STONE, dark: SHADOW, trim: PALE, eyes: '#5fffd4' }, detail, 'raised'),
        { at: [side * 3.5, 0.42, z], turn: [0, (-side * Math.PI) / 2, 0], size: 1.12 },
      );
    }
    // The beam that rests on their hands.
    for (let slab = 0; slab < pick(detail, 5, 5, 1); slab++) {
      const long = 11.8 / pick(detail, 5, 5, 1);
      const z = -5.9 + (slab + 0.5) * long;
      part.add('matte', rounded([1.35, 0.62, long - 0.03], 0.05, detail), {
        at: [side * 2.95, 5.6, z],
        colour: PALE,
        vary: 0.06,
      });
      part.add('matte', rounded([1.75, 0.4, long - 0.03], 0.05, detail), {
        at: [side * 3.1, 6.12, z],
        colour: STONE,
        vary: 0.06,
      });
    }
    // Lit marks along the inside of the beam.
    if (detail < 2) {
      for (let mark = 0; mark < 11; mark++) {
        const rows = MARKS[(mark * 3 + (side + 1)) % 4] as readonly string[];
        rows.forEach((row, line) =>
          [...row].forEach((each, column) => {
            if (each !== '#') return;
            block(
              part,
              'glow',
              [0.05, 0.085, 0.085],
              [side * 2.27, 5.75 - line * 0.1, -5.2 + mark * 1.04 + column * 0.1],
              JADE,
              detail,
            );
          }),
        );
      }
    }
    for (const z of [-2.1, 2.1]) fireBowl(part, [side * 2.95, 0.42, z], 1.5, 0.95, SHADOW, detail);
  }
  // Slabs across the top, with gaps between them, and a lantern on a chain in each gap.
  const slabs = pick(detail, 9, 9, 5);
  for (let slab = 0; slab < slabs; slab++) {
    const z = -5.3 + (slab * 10.6) / (slabs - 1);
    const isHigh = slab % 4 === 0;
    part.add(
      'matte',
      rounded([isHigh ? 8.6 : 8.0, isHigh ? 0.75 : 0.45, isHigh ? 1.05 : 0.95], 0.06, detail),
      {
        at: [(rough(slab, 1) - 0.5) * 0.2, 6.55 + (isHigh ? 0.14 : 0), z],
        turn: [0, (rough(slab, 2) - 0.5) * 0.05, 0],
        colour: isHigh ? PALE : STONE,
        vary: 0.07,
      },
    );
    if (isHigh) {
      for (const face of [-1, 1]) {
        part.add('metal', rounded([1.1, 0.5, 0.08], 0.03, detail), {
          at: [0, 6.7, z + face * 0.55],
          colour: BRONZE,
        });
        part.add('glow', rounded([0.7, 0.2, 0.08], 0.03, detail), {
          at: [0, 6.7, z + face * 0.58],
          colour: JADE,
        });
      }
    }
  }
  if (detail < 2) {
    for (const z of [-3.3, -0.7, 2, 4.6]) {
      for (const side of [-1, 1]) {
        block(part, 'metal', [0.03, 0.7, 0.03], [side * 1.75, 6.05, z], '#2f2a24', detail);
        lantern(part, [side * 1.75, 5.45, z], 0.5, detail);
      }
    }
    // Pieces that have fallen from the roof.
    for (let index = 0; index < 14; index++) {
      const side = index % 2 ? 1 : -1;
      part.add('matte', rounded([0.3 + rough(index, 1) * 0.3, 0.25, 0.4], 0.04, detail), {
        at: [side * (2.45 + rough(index, 3) * 0.3), 0.55, (rough(index, 4) - 0.5) * 10.5],
        turn: [rough(index, 5), rough(index, 6) * 3, 0.2],
        colour: index % 3 ? STONE : SHADOW,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: hall(detail) }),
  shading: 0.55,
} satisfies ModelSource;
