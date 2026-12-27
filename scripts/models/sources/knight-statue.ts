import { SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, lathe, rounded, sheet } from '../kit/fairground.ts';
import { soft } from '../kit/buildings.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { making } from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';
import { STONE, shield } from '../kit/zones.ts';

const [STEEL, PALE, MAIL, RED] = ['#aab1bd', '#c9ced8', '#5b606b', '#b3242a'];

/** A long sword that points down, with its pommel at the top. */
const sword = (detail: Detail): Part =>
  making((part) => {
    const blade: Flat[] = [
      [0, 0],
      [0.045, 0.12],
      [0.055, 1.02],
      [0, 1.02],
    ];
    part.add('metal', lathe(blade, 4), { size: [1, 1, 0.32], colour: '#dfe4ec' });
    part.add('gold', rounded([0.42, 0.055, 0.07], 0.02, detail), {
      at: [0, 1.04, 0],
      colour: PAINT.gold,
    });
    bar(part, 'cloth', [0, 1.05, 0], [0, 1.31, 0], 0.028, '#5b2f1c', detail);
    part.add('gold', new SphereGeometry(0.058, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
      at: [0, 1.35, 0],
      colour: PAINT.gold,
    });
  });

/** A knight in full armour, 2 m tall, who leans on his sword. */
const knight = (detail: Detail): Part =>
  making((part) => {
    const cell = pick(detail, 0.042, 0.075, 0.1);
    const shape = (form: Form, low: Point, high: Point, colour: string, size = cell) =>
      part.add(
        'metal',
        sculpt(form, low, high, size, () => colour),
      );
    // Mail shows wherever the plates do not meet.
    const mail = blend(
      0.05,
      mirrored(limb([0.15, 0.86, 0], [0.2, 0.14, 0], 0.1, 0.08)),
      limb([0, 0.85, 0], [0, 1.5, 0], 0.2, 0.17),
      mirrored(limb([0.34, 1.42, 0], [0.42, 1.12, 0.1], 0.09, 0.075)),
      mirrored(limb([0.42, 1.12, 0.1], [0.06, 1.2, 0.36], 0.075, 0.06)),
    );
    shape(mail, [-0.6, 0.02, -0.3], [0.6, 1.78, 0.5], MAIL);
    const plates = blend(
      0.02,
      egg([0, 1.28, 0.03], [0.3, 0.3, 0.215]),
      // Greaves, knees, shoulders and gauntlets.
      mirrored(limb([0.195, 0.42, 0.01], [0.205, 0.16, 0.0], 0.115, 0.095)),
      mirrored(egg([0.18, 0.5, 0.05], [0.115, 0.1, 0.12])),
      mirrored(limb([0.16, 0.8, 0.01], [0.175, 0.62, 0.01], 0.13, 0.115)),
      mirrored(egg([0.35, 1.45, 0], [0.17, 0.15, 0.17])),
      mirrored(egg([0.43, 1.12, 0.09], [0.1, 0.1, 0.1])),
    );
    shape(plates, [-0.62, 0.05, -0.32], [0.62, 1.68, 0.36], STEEL);
    const ends = blend(
      0.03,
      mirrored(egg([0.21, 0.07, 0.08], [0.105, 0.085, 0.2])),
      mirrored(limb([0.24, 1.17, 0.23], [0.06, 1.24, 0.37], 0.075, 0.085)),
    );
    shape(ends, [-0.4, -0.02, -0.2], [0.4, 1.38, 0.5], PALE);
    // A red skirt with a gold hem, below a belt.
    const sides = pick(detail, 30, 16, 8);
    part.add(
      'cloth',
      lathe(
        [
          [0.4, 0.56],
          [0.33, 0.8],
          [0.235, 0.98],
        ],
        sides,
      ),
      {
        size: [1, 1, 0.8],
        colour: RED,
      },
    );
    part.add(
      'cloth',
      lathe(
        [
          [0.41, 0.55],
          [0.397, 0.6],
        ],
        sides,
      ),
      { size: [1, 1, 0.8], colour: '#f0c14b' },
    );
    part.add('gold', new TorusGeometry(0.24, 0.028, pick(detail, 8, 5, 3), sides), {
      at: [0, 0.99, 0.01],
      turn: [Math.PI / 2, 0, 0],
      size: [1, 0.82, 1.3],
      colour: PAINT.brass,
    });
    // The helm: a tall bucket with a slit to look through.
    const helm: Flat[] = [
      [0.17, 1.55],
      [0.195, 1.6],
      [0.195, 1.86],
      [0.16, 1.98],
      [0.08, 2.05],
      [0, 2.06],
    ];
    part.add('metal', lathe(helm, sides), { size: [0.94, 1, 1.04], colour: PALE });
    if (detail < 2) {
      part.add('gold', rounded([0.04, 0.4, 0.03], 0.01, detail), {
        at: [0, 1.76, 0.203],
        colour: PAINT.gold,
      });
      for (const side of [-1, 1]) {
        part.add('gold', rounded([0.15, 0.022, 0.03], 0.008, detail), {
          at: [side * 0.085, 1.862, 0.176],
          turn: [0, side * 0.5, 0],
          colour: PAINT.gold,
        });
        part.box('matte', [0.13, 0.034, 0.03], {
          at: [side * 0.09, 1.826, 0.176],
          turn: [0, side * 0.5, 0],
          colour: '#101216',
        });
        for (let row = 0; row < 3; row++)
          for (let hole = 0; hole < 2; hole++)
            part.add('matte', new SphereGeometry(0.012, 6, 4), {
              at: [side * (0.06 + hole * 0.045), 1.62 + row * 0.05, 0.192 - hole * 0.022],
              colour: '#101216',
            });
      }
    }
    // Three red plumes sweep back from the top.
    for (const [index, lean] of [0, -0.07, 0.07].entries())
      part.add(
        'cloth',
        sweep({
          path: [
            [0, 2.0, -0.02],
            [lean * 0.6, 2.24 - index * 0.02, -0.06],
            [lean * 1.4, 2.27 - index * 0.05, -0.26],
            [lean * 2, 2.04 - index * 0.05, -0.42],
            [lean * 2.2, 1.86, -0.42],
          ],
          rows: pick(detail, 22, 9, 4),
          sides: pick(detail, 9, 6, 4),
          radius: (along, side) =>
            (0.02 + 0.065 * Math.sin(Math.PI * Math.min(1, along * 1.04)) ** 0.7) *
            (detail === 0 && side % 2 ? 0.8 : 1),
        }),
        { colour: index ? '#8f1a20' : '#d0343a' },
      );
    // The cape behind him.
    part.add('cloth', cape(detail), { colour: RED });
    part.join(sword(detail), { at: [0, 0, 0.42] });
  });

/** Red cloth that falls from the shoulders in folds. */
const cape = (detail: Detail) =>
  sheet(pick(detail, 20, 10, 4), pick(detail, 12, 6, 2), (u, v): Point => {
    const side = u * 2 - 1;
    const fold = Math.sin(u * 19) * 0.035 * v;
    return [side * (0.3 + v * 0.14), 1.52 - v * 1.4, side * side * 0.12 - 0.2 - v * 0.3 + fold];
  });

function statue(detail: Detail): Part {
  const part = new Part();
  part.add('matte', soft([1.62, 0.2, 1.62], 0.05, detail), { at: [0, 0.1, 0], colour: '#8f8776' });
  if (detail === 2) part.box('matte', [1.24, 0.6, 1.24], { at: [0, 0.5, 0], colour: STONE[1] });
  else {
    part.box('matte', [1.16, 0.6, 1.16], { at: [0, 0.5, 0], colour: '#8b8374' });
    for (const [row, y] of [0.35, 0.65].entries())
      for (let side = 0; side < 4; side++) {
        const cuts = row ? [-0.62, -0.1, 0.44] : [-0.62, 0.1, 0.44];
        const block = new Part();
        for (const [index, from] of cuts.entries()) {
          const to = cuts[index + 1] ?? 0.44;
          if (to - from < 0.05) continue;
          block.add('matte', soft([to - from - 0.02, 0.28, 0.18], 0.03, detail), {
            at: [(from + to) / 2, y, 0.53],
            colour: STONE[(index + row + side) % 4] as string,
            vary: 0.06,
          });
        }
        part.join(block, { turn: [0, (side * Math.PI) / 2, 0] });
      }
  }
  part.add('matte', soft([1.42, 0.14, 1.42], 0.05, detail), {
    at: [0, 0.86, 0],
    colour: '#c2b9a5',
  });
  part.join(knight(detail), { at: [0, 0.94, -0.06] });
  shield(part, [0, 0.5, 0.64], 0.42, ['#23539c', '#f0c14b'], detail);
  return part;
}

export default {
  build: (detail) => ({ static: statue(detail) }),
  shading: 0.4,
} satisfies ModelSource;
