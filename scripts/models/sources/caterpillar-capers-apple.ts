import { SphereGeometry } from 'three';
import type { Point } from '../kit/coaster.ts';
import { sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { blend, carve, egg, limb, sculpt } from '../kit/sculpt.ts';

/** A huge apple that the caterpillar has eaten its way through. The rails are 0.9 m up. */
const [RED, GOLD, FLESH, SKIN, STEM] = ['#d92b2f', '#f2b63c', '#f6dc92', '#f0cf78', '#6b4426'];
const HOLE = limb([0, 2.55, -8], [0, 2.55, 8], 2.2);

function build(detail: Detail): Part {
  const part = new Part();
  const whole = carve(
    0.5,
    blend(0.9, egg([0, 4.1, 0], [3.75, 3.2, 3.75]), egg([0, 2.6, 0], [3.1, 2.75, 3.1])),
    // The dip round the stalk.
    egg([0, 7.6, 0], [1.0, 1.15, 1.0]),
  );
  // Bites round both mouths of the hole leave a wavy edge.
  const eaten = carve(
    0.08,
    whole,
    HOLE,
    egg([1.5, 4.2, 3.7], [0.85, 0.8, 0.8]),
    egg([-1.7, 3.9, 3.7], [0.8, 0.8, 0.7]),
    egg([0.1, 4.75, 3.7], [0.8, 0.6, 0.8]),
    egg([-1.4, 4.3, -3.7], [0.8, 0.7, 0.8]),
    egg([1.5, 4.0, -3.7], [0.8, 0.8, 0.7]),
    // A smaller hole, for the friend who lives here.
    egg([3.6, 4.6, 0.6], [1.2, 0.62, 0.62]),
  );
  part.add(
    'gloss',
    sculpt(
      eaten,
      [-3.95, -0.3, -3.95],
      [3.95, 7.6, 3.95],
      pick(detail, 0.12, 0.24, 0.5),
      (x, y, z) => {
        const deep = whole(x, y, z);
        if (deep < -0.13) return FLESH;
        if (deep < -0.05) return SKIN;
        const streak = Math.sin(Math.atan2(z, x) * 23 + Math.sin(y * 3) * 0.6);
        return streak > 0.72 && y > 2
          ? '#e8583a'
          : y < 0.9 || (y > 6.6 && streak > -0.2)
            ? GOLD
            : RED;
      },
    ),
  );
  part.add(
    'wood',
    sweep({
      path: [
        [0, 6.3, 0],
        [0.05, 7.1, 0],
        [0.3, 7.95, 0.1],
      ],
      rows: pick(detail, 12, 7, 4),
      sides: pick(detail, 12, 8, 5),
      radius: (along) => 0.13 + along * along * 0.09,
    }),
    { colour: STEM },
  );
  const leaf = (flip: boolean) =>
    sheet(
      pick(detail, 14, 8, 4),
      pick(detail, 22, 12, 5),
      (u, v): Point => {
        const half = Math.sin(Math.PI * Math.min(1, 0.03 + v * 0.97)) ** 0.8 * 0.62;
        const side = u * 2 - 1;
        return [
          0.15 + v * 2.1,
          7.35 + Math.sin(v * 2.6) * 0.5 - (1 - Math.abs(side)) * 0.1,
          side * half,
        ];
      },
      flip,
    );
  part.add('leaf', leaf(true), {
    colour: (_x, _y, z) => (Math.abs(z) < 0.05 ? '#c9ec8c' : '#5cb83f'),
  });
  part.add('leaf', leaf(false), { at: [0, -0.03, 0], colour: '#4a9a38' });
  // A small worm looks out of the side.
  const worm = sweep({
    path: [
      [2.6, 4.5, 0.6],
      [3.3, 4.55, 0.6],
      [3.62, 4.95, 0.62],
      [3.66, 5.3, 0.64],
    ],
    rows: pick(detail, 26, 13, 5),
    sides: pick(detail, 16, 9, 5),
    radius: (along) => 0.25 + Math.sin(along * 40) * 0.015,
  });
  part.add('gloss', worm, { colour: '#f2a65a' });
  part.add('gloss', new SphereGeometry(0.31, pick(detail, 22, 12, 7), pick(detail, 14, 8, 5)), {
    at: [3.6, 5.45, 0.64],
    colour: '#f7b970',
  });
  if (detail < 2) {
    for (const side of [-1, 1]) {
      part.add('gloss', new SphereGeometry(0.085, 12, 8), {
        at: [3.82, 5.58, 0.64 + side * 0.12],
        colour: '#ffffff',
      });
      part.add('gloss', new SphereGeometry(0.045, 10, 6), {
        at: [3.88, 5.58, 0.64 + side * 0.12],
        colour: '#1d1a1a',
      });
      part.add('gloss', new SphereGeometry(0.05, 8, 6), {
        at: [3.8, 5.42, 0.64 + side * 0.2],
        colour: '#ef7f7a',
      });
    }
    part.add(
      'gloss',
      tube(
        [
          [3.87, 5.42, 0.55],
          [3.9, 5.37, 0.64],
          [3.87, 5.42, 0.73],
        ],
        0.014,
        detail,
      ),
      { colour: '#8a3b2a' },
    );
    // Pips in the walls, crumbs on the ground, and grass round the foot.
    for (let pip = 0; pip < 8; pip++) {
      const side = pip % 2 ? 1 : -1;
      const angle = 0.35 + (pip % 4) * 0.22;
      part.add('gloss', new SphereGeometry(0.16, 12, 8), {
        at: [side * Math.cos(angle) * 2.17, 2.55 + Math.sin(angle) * 2.17, -2.1 + pip * 0.6],
        size: [0.5, 1.4, 0.75],
        colour: '#5b2f1a',
      });
    }
    for (let blade = 0; blade < 60; blade++) {
      const angle = blade * 2.4;
      const out = 2.9 + ((blade * 0.618) % 1) * 0.9;
      const [x, z] = [Math.cos(angle) * out, Math.sin(angle) * out];
      if (Math.abs(x) < 1.6) continue;
      const tall = 0.5 + ((blade * 0.382) % 1) * 0.5;
      part.add(
        'leaf',
        sweep({
          path: [
            [x, 0, z],
            [x * 1.01, tall * 0.6, z * 1.01],
            [x * 1.05, tall, z * 1.05],
          ],
          rows: 5,
          sides: 4,
          radius: (along) => 0.05 * (1.02 - along),
        }),
        { colour: blade % 3 ? '#5fae3c' : '#7cc653' },
      );
    }
    // Drops of juice that shine at night.
    for (let drop = 0; drop < 14; drop++) {
      const angle = (drop / 13) * Math.PI;
      for (const z of [-2.7, 2.7])
        part.add('glow', new SphereGeometry(0.07, 10, 7), {
          at: [Math.cos(angle) * 2.14, 2.6 + Math.sin(angle) * 2.12, z],
          colour: '#ffe9a0',
        });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
