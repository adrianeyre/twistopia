import { CylinderGeometry, SphereGeometry } from 'three';
import { boat, foredeck, gunwale, hide, tentacle } from '../kit/boats.ts';
import type { BoatLook, Hull } from '../kit/boats.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

const [TIMBER, DARK, TEAL, BRASS, BONE] = ['#8a5a34', '#5d3b22', '#1f7d86', '#d0a24a', '#efe2c4'];
const RED = '#a63a2c';
const HULL: Hull = { bowHeight: 1.02, sternHeight: 0.86, side: 0.6, transom: 0.62, taper: 0.4 };
const LOOK: BoatLook = {
  style: 'water',
  frame: DARK,
  wheel: BRASS,
  seat: '#6d4427',
  padding: TEAL,
  bar: RED,
  holds: 'lap',
  floor: 0.7,
  hull: HULL,
  material: 'wood',
  // Planks, with a dark line where each overlaps the next.
  outside: (down) => (down < 0.1 ? DARK : Math.floor(down * 18) % 3 === 0 ? '#6d4427' : TIMBER),
  sternBoard: '#7a4a28',
  inside: '#7a5030',
  boards: '#a87848',
  trim: BRASS,
};

/** A longboat with painted shields along its sides. */
function car(detail: Detail): Part {
  const part = new Part();
  boat(part, LOOK, detail);
  foredeck(part, HULL, -1.42, 0.07, '#94643a', detail, 'wood');
  for (const side of [-1, 1]) {
    const line = gunwale(HULL, side, 40, 0, 0);
    [9, 14.5, 20, 25.5, 31].forEach((place, index) => {
      const [x, y, z] = line[Math.round(place)] as Point;
      const turn = [0, 0, -side * (Math.PI / 2 - 0.1)] as const;
      const colour = [RED, BONE, TEAL][index % 3] as string;
      const middle: Point = [x + side * 0.035, y + 0.02, z];
      part.add('gloss', new CylinderGeometry(0.23, 0.25, 0.04, pick(detail, 24, 12, 6)), {
        at: middle,
        turn,
        colour,
      });
      if (detail === 2) return;
      part.add('gold', new SphereGeometry(0.07, pick(detail, 12, 8, 4), 6), {
        at: [middle[0] + side * 0.02, middle[1], middle[2]],
        colour: BRASS,
      });
      for (let spoke = 0; spoke < 4; spoke++) {
        const angle = (spoke / 4) * Math.PI * 2 + 0.4;
        part.add('gloss', new SphereGeometry(0.03, 6, 4), {
          at: [
            middle[0] + side * 0.018,
            middle[1] + Math.cos(angle) * 0.155,
            middle[2] + Math.sin(angle) * 0.155,
          ],
          colour: index % 3 === 1 ? RED : BONE,
        });
      }
    });
  }
  return part;
}

/** A carved sea serpent looks out for the Kraken, over a lantern. */
function nose(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.12,
    limb([0, 0.62, -1.96], [0, 1.0, -2.28], 0.16, 0.13),
    limb([0, 1.0, -2.28], [0, 1.24, -2.24], 0.13, 0.12),
    egg([0, 1.3, -2.4], [0.15, 0.13, 0.24]),
    egg([0, 1.24, -2.62], [0.1, 0.075, 0.14]),
    limb([0, 1.17, -2.36], [0, 1.1, -2.62], 0.07, 0.045),
    mirrored(ball([0.09, 1.39, -2.42], 0.06)),
    mirrored(limb([0.07, 1.4, -2.28], [0.13, 1.5, -2.06], 0.04, 0.012)),
  );
  part.add(
    'wood',
    sculpt(
      form,
      [-0.36, 0.4, -2.86],
      [0.36, 1.62, -1.7],
      pick(detail, 0.032, 0.06, 0.12),
      (x, y) => (Math.abs(x) < 0.045 && y > 1.38 ? TEAL : '#9a6a3a'),
    ),
  );
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(0.035, pick(detail, 10, 7, 4), pick(detail, 7, 5, 3)), {
      at: [side * 0.125, 1.4, -2.46],
      colour: '#ffd46a',
    });
    if (detail === 2) continue;
    // Teeth, and a mane of small plates down the neck.
    for (let tooth = 0; tooth < 4; tooth++) {
      part.add(
        'gloss',
        lathe(
          [
            [0.016, 0],
            [0, 0.05],
          ],
          5,
        ),
        {
          at: [side * (0.075 - tooth * 0.006), 1.19, -2.5 - tooth * 0.05],
          turn: [Math.PI, 0, 0],
          colour: BONE,
        },
      );
    }
  }
  if (detail < 2) {
    for (let plate = 0; plate < 6; plate++) {
      const share = plate / 5;
      part.add(
        'gloss',
        cutout(
          polygon([
            [0, 0],
            [0.13, 0.03],
            [0.02, 0.13],
          ]),
          0.03,
          detail,
        ),
        {
          at: [0.015, 0.78 + share * 0.62, -1.96 - Math.sin(share * 2.4) * 0.2],
          turn: [0, -Math.PI / 2, 0.2],
          colour: share > 0.5 ? TEAL : RED,
        },
      );
    }
  }
  bar(part, 'metal', [0, 1.12, -2.6], [0, 0.98, -2.66], 0.012, PAINT.iron, detail);
  part.add('bulb', new CylinderGeometry(0.05, 0.06, 0.12, 6), {
    at: [0, 0.9, -2.67],
    colour: PAINT.bulb,
  });
  part.add('gold', new CylinderGeometry(0.02, 0.075, 0.05, 6), {
    at: [0, 0.985, -2.67],
    colour: BRASS,
  });
  return part;
}

/** Something has taken hold of the last boat. */
function tail(detail: Detail): Part {
  const part = new Part();
  tentacle(
    part,
    {
      path: [
        [0.5, -0.1, 2.12],
        [0.42, 0.5, 2.16],
        [0.16, 0.86, 2.12],
        [-0.16, 0.98, 2.0],
        [-0.36, 1.12, 2.02],
        [-0.36, 1.3, 2.12],
        [-0.22, 1.34, 2.18],
        [-0.18, 1.24, 2.17],
      ],
      from: 0.15,
      to: 0.035,
      belly: [0, 0.3, -1],
      skin: hide,
      pale: '#f0b9a0',
      suckers: 5,
    },
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.55,
} satisfies ModelSource;
