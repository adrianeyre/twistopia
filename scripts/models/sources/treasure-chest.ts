import {
  BoxGeometry,
  CylinderGeometry,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, lathe, sheet } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { spread } from '../kit/plants.ts';
import { pebbles, sand } from '../kit/wild.ts';

const [WOOD, DARK, BRASS] = ['#7a4726', '#4a2a18', '#c08a32'];
const [HALF, DEEP, TALL] = [0.72, 0.44, 0.56];

function chest(detail: Detail): Part {
  const part = new Part();
  const boards = pick(detail, 4, 4, 1);
  for (let index = 0; index < boards; index++) {
    const high = TALL / boards;
    const y = (index + 0.5) * high;
    for (const z of [-DEEP, DEEP]) {
      part.box('wood', [HALF * 2, high - (detail < 2 ? 0.01 : 0), 0.06], {
        at: [0, y, z],
        colour: WOOD,
        vary: 0.13,
      });
    }
    for (const x of [-HALF, HALF]) {
      part.box('wood', [0.06, high - (detail < 2 ? 0.01 : 0), DEEP * 2], {
        at: [x, y, 0],
        colour: WOOD,
        vary: 0.13,
      });
    }
  }
  part.box('wood', [HALF * 2, 0.05, DEEP * 2], { at: [0, 0.03, 0], colour: DARK });
  // The lid is half a barrel, thrown open behind.
  const lid = new Part();
  const staves = pick(detail, 7, 5, 3);
  for (let index = 0; index < staves; index++) {
    for (const [radius, flip] of [
      [DEEP + 0.02, false],
      [DEEP - 0.04, true],
    ] as const) {
      lid.add(
        'wood',
        sheet(
          2,
          1,
          (u, v) => {
            const angle = ((index + v * 0.97) / staves) * Math.PI;
            return [
              (u - 0.5) * HALF * 2.04,
              Math.sin(angle) * radius * 0.82,
              DEEP + Math.cos(angle) * radius,
            ];
          },
          !flip,
        ),
        { colour: flip ? DARK : WOOD, vary: 0.13 },
      );
    }
  }
  for (const x of [-HALF, HALF]) {
    const arc = Array.from(
      { length: pick(detail, 15, 9, 5) },
      (_, index, share = index / pick(detail, 14, 8, 4)) => {
        const angle = share * Math.PI;
        return [DEEP + Math.cos(angle) * DEEP, Math.sin(angle) * DEEP * 0.82] as const;
      },
    );
    lid.add('wood', cutout(polygon(arc), 0.05, detail), {
      at: [x + 0.025, 0, 0],
      turn: [0, -Math.PI / 2, 0],
      colour: WOOD,
    });
  }
  const straps = [-0.5, 0, 0.5];
  if (detail < 2) {
    for (const x of straps) {
      lid.add(
        'gold',
        sheet(
          1,
          pick(detail, 16, 8, 0),
          (u, v) => {
            const angle = v * Math.PI;
            return [
              x + (u - 0.5) * 0.09,
              Math.sin(angle) * (DEEP + 0.035) * 0.83,
              DEEP + Math.cos(angle) * (DEEP + 0.035),
            ];
          },
          true,
        ),
        { colour: BRASS },
      );
      for (const z of [-DEEP - 0.035, DEEP + 0.035]) {
        part.box('gold', [0.09, TALL, 0.02], { at: [x, TALL / 2, z], colour: BRASS });
        for (const y of [0.08, 0.28, 0.48]) {
          part.add('gold', new SphereGeometry(0.016, 6, 4), {
            at: [x, y, z * 1.02],
            colour: PAINT.gold,
          });
        }
      }
    }
    for (const x of [-HALF, HALF]) {
      for (const z of [-DEEP, DEEP]) {
        part.box('gold', [0.1, TALL + 0.01, 0.1], { at: [x, TALL / 2, z], colour: BRASS });
      }
      part.add('gold', new TorusGeometry(0.09, 0.016, 6, pick(detail, 16, 8, 0), Math.PI), {
        at: [x * 1.06, 0.36, 0],
        turn: [Math.PI, Math.PI / 2, 0],
        colour: BRASS,
      });
    }
    // The lock hangs open.
    part.box('gold', [0.2, 0.2, 0.03], { at: [0, TALL - 0.1, DEEP + 0.05], colour: PAINT.gold });
    part.add('matte', new CylinderGeometry(0.02, 0.02, 0.01, 10), {
      at: [0, TALL - 0.09, DEEP + 0.068],
      turn: [Math.PI / 2, 0, 0],
      colour: '#1c1410',
    });
  }
  part.join(lid, { at: [0, TALL + 0.01, -DEEP + 0.02], turn: [-1.85, 0, 0] });
  return part;
}

function gold(part: Part, detail: Detail): void {
  // A heap that fills the chest and spills over the front.
  part.add('gold', new SphereGeometry(1, pick(detail, 28, 14, 8), pick(detail, 12, 6, 4)), {
    at: [0, TALL - 0.08, 0],
    size: [HALF * 0.95, 0.3, DEEP * 0.95],
    colour: '#d99f24',
  });
  if (detail === 2) return;
  const coin = new CylinderGeometry(0.05, 0.05, 0.013, pick(detail, 12, 7, 0));
  const count = pick(detail, 190, 60, 0);
  for (let index = 0; index < count; index++) {
    const [angle, out] = [random() * Math.PI * 2, Math.sqrt(random()) * 0.97];
    const [x, z] = [Math.sin(angle) * out * HALF * 0.95, Math.cos(angle) * out * DEEP * 0.95];
    part.add('gold', coin, {
      at: [x, TALL - 0.07 + 0.3 * Math.sqrt(1 - out * out), z],
      turn: [spread(-0.6, 0.6) + z, random() * 3, spread(-0.6, 0.6) - x * 0.7],
      size: pick(detail, 1, 1.7, 1),
      colour: index % 5 === 0 ? '#ffd968' : '#eeb533',
    });
  }
  for (let index = 0; index < pick(detail, 34, 12, 0); index++) {
    const x = spread(-0.62, 0.72);
    part.add('gold', coin, {
      at: [x, 0.17 + spread(-0.03, 0.02), DEEP + 0.14 + random() * 0.32],
      turn: [spread(-0.3, 0.6), 0, spread(-0.4, 0.4)],
      size: pick(detail, 1, 1.5, 1),
      colour: '#eeb533',
    });
  }
  const gems = ['#c8203a', '#1f8f5a', '#2f5fc8', '#8a3fb0', '#e8f4fa'];
  for (let index = 0; index < pick(detail, 16, 8, 0); index++) {
    const [angle, out] = [index * 2.4, 0.25 + (index % 4) * 0.2];
    part.add('gloss', new OctahedronGeometry(0.052, 0), {
      at: [
        Math.sin(angle) * out * HALF * 0.9,
        TALL - 0.03 + 0.3 * Math.sqrt(1 - out * out),
        Math.cos(angle) * out * DEEP * 0.9,
      ],
      turn: [index, index * 2, 0],
      size: [1, 0.8, 1],
      colour: gems[index % gems.length] as string,
    });
  }
  // A crown, a cup, and a string of pearls over the side.
  const crown = new Part();
  crown.add('gold', new CylinderGeometry(0.13, 0.115, 0.08, pick(detail, 24, 12, 0), 1, true), {
    colour: PAINT.gold,
  });
  crown.add('cloth', new SphereGeometry(0.1, 14, 8), {
    at: [0, 0.03, 0],
    size: [1, 0.7, 1],
    colour: '#a01f34',
  });
  for (let point = 0; point < 8; point++) {
    const angle = (point / 8) * Math.PI * 2;
    crown.add('gold', new CylinderGeometry(0, 0.036, 0.1, 4), {
      at: [Math.sin(angle) * 0.128, 0.08, Math.cos(angle) * 0.128],
      colour: PAINT.gold,
    });
    crown.add('gloss', new SphereGeometry(0.018, 7, 5), {
      at: [Math.sin(angle) * 0.13, 0.142, Math.cos(angle) * 0.13],
      colour: gems[point % 4] as string,
    });
  }
  part.join(crown, { at: [-0.26, TALL + 0.24, 0.1], turn: [0.25, 0, 0.3], size: 1.15 });
  part.add(
    'gold',
    lathe(
      [
        [0, 0],
        [0.08, 0],
        [0.03, 0.03],
        [0.02, 0.12],
        [0.08, 0.17],
        [0.1, 0.27],
        [0.085, 0.27],
        [0.06, 0.18],
      ],
      pick(detail, 18, 10, 0),
    ),
    { at: [0.36, TALL + 0.1, 0.12], turn: [0.3, 0, -0.55], colour: PAINT.gold },
  );
  for (let bead = 0; bead < pick(detail, 22, 11, 0); bead++) {
    const share = bead / pick(detail, 21, 10, 1);
    part.add('gloss', new SphereGeometry(0.022, 7, 5), {
      at: [0.05 + share * 0.3, TALL + 0.17 - share ** 2 * 0.55, 0.28 + Math.min(0.24, share * 0.5)],
      colour: '#f7f1ea',
    });
  }
}

function treasure(detail: Detail): Part {
  const part = new Part();
  sand(part, [0, 0, 0], [1.42, 0.17, 1.3], detail);
  const box = chest(detail);
  gold(box, detail);
  part.join(box, { at: [0, 0.08, -0.12], turn: [0.05, -0.2, 0.05] });
  // The spade that found it.
  bar(part, 'wood', [1.05, 0.1, 0.25], [1.18, 1.05, 0.1], 0.022, PAINT.pine, detail);
  bar(part, 'wood', [1.1, 1.06, 0.18], [1.27, 1.06, 0.02], 0.022, PAINT.pine, detail);
  part.add('metal', new BoxGeometry(0.2, 0.26, 0.02, 2, 2, 1), {
    at: [1.04, 0.12, 0.27],
    turn: [0.16, 0.75, -0.13],
    colour: '#7d868c',
  });
  pebbles(
    part,
    [
      [-1.05, 0.5, 0.1],
      [-0.9, 0.72, 0.06],
      [0.7, 0.95, 0.07],
    ],
    ['#b7a582', '#9c8c70'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: treasure(detail) }),
  shading: 0.45,
} satisfies ModelSource;
