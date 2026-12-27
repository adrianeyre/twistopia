import { CylinderGeometry, Path, Shape, SphereGeometry, TorusGeometry } from 'three';
import { cutout, soft } from '../kit/buildings.ts';
import { bar, rounded } from '../kit/fairground.ts';
import { arm, burglarHead, coins, goldBars, poundSign, sack, striped } from '../kit/heist.ts';
import { ground } from '../kit/masonry.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/**
 * A safe as big as a house, with its round door wide open. The train goes in by the door and out
 * through the hole that somebody made in the back. The rails are 3 m up.
 */
const [STEEL, DARK, PALE, GOLD] = ['#5b6b78', '#2f3b46', '#9fb0bb', '#d9a92f'];
const [HALF, HIGH, FRONT, BACK] = [4.9, 7, 1, -6.1];
const [MIDDLE, HOLE] = [2.85, 2.6];

function vault(detail: Detail): Part {
  const part = new Part();
  ground(part, [5.4, 6.4], ['#8b8d8c', '#77797a'], detail);
  const curve = pick(detail, 20, 10, 4);
  const wall = (hole: Path) => {
    const shape = new Shape()
      .moveTo(-HALF, 0.1)
      .lineTo(HALF, 0.1)
      .lineTo(HALF, HIGH)
      .lineTo(-HALF, HIGH)
      .closePath();
    shape.holes.push(hole);
    return cutout(shape, 0.4, detail, curve);
  };
  part.add('metal', wall(new Path().absarc(0, MIDDLE, HOLE, 0, Math.PI * 2, true)), {
    at: [0, 0, FRONT - 0.4],
    colour: STEEL,
  });
  // The way out was not made by the people who built the safe.
  const jagged = new Path();
  const teeth = 17;
  for (let tooth = 0; tooth <= teeth; tooth++) {
    const angle = -(tooth / teeth) * Math.PI * 2;
    const out = HOLE + (tooth % 2 ? 0.45 : -0.1) + 0.12 * Math.sin(tooth * 2.7);
    const [x, y] = [Math.cos(angle) * out, Math.max(0.12, MIDDLE + Math.sin(angle) * out)];
    if (tooth === 0) jagged.moveTo(x, y);
    else jagged.lineTo(x, y);
  }
  part.add('metal', wall(jagged), { at: [0, 0, BACK], colour: STEEL });
  for (const side of [-1, 1])
    part.box('metal', [0.4, HIGH - 0.1, FRONT - BACK - 0.7], {
      at: [side * (HALF - 0.2), HIGH / 2 + 0.05, (FRONT + BACK) / 2],
      colour: STEEL,
    });
  part.box('metal', [HALF * 2, 0.2, FRONT - BACK], {
    at: [0, HIGH + 0.1, (FRONT + BACK) / 2],
    colour: STEEL,
  });
  part.box('metal', [HALF * 2 - 0.6, 0.06, FRONT - BACK - 0.5], {
    at: [0, 0.18, (FRONT + BACK) / 2],
    colour: '#4a5662',
  });
  // Edges trimmed with gold, and rivets along the plates.
  for (const z of [FRONT + 0.02, BACK - 0.02]) {
    const facing = z > 0 ? 1 : -1;
    for (const [from, to] of [
      [
        [-HALF, 0.1, z],
        [-HALF, HIGH + 0.2, z],
      ],
      [
        [HALF, 0.1, z],
        [HALF, HIGH + 0.2, z],
      ],
      [
        [-HALF, HIGH + 0.2, z],
        [HALF, HIGH + 0.2, z],
      ],
    ] as const)
      bar(part, 'gold', from, to, 0.13, GOLD, detail);
    if (detail === 2) continue;
    for (let rivet = 0; rivet < 14; rivet++)
      for (const y of [0.55, HIGH - 0.45])
        if (y > 1 || Math.abs(rivet - 6.5) > 4)
          part.add('metal', new SphereGeometry(0.09, 9, 5), {
            at: [-HALF + 0.5 + rivet * 0.685, y, z + facing * 0.01],
            colour: PALE,
          });
  }
  for (const [x, z] of [
    [HALF, 0],
    [-HALF, 0],
  ] as const) {
    bar(part, 'gold', [x, HIGH + 0.2, FRONT], [x, HIGH + 0.2, BACK], 0.13, GOLD, detail);
    if (detail < 2)
      for (const at of [-4.4, -2.55, -0.7])
        part.add('metal', rounded([0.12, HIGH - 1.1, 0.4], 0.05, detail), {
          at: [x * 1.012, HIGH / 2, at + z],
          colour: DARK,
        });
  }
  // The rim of the doorway.
  const round = pick(detail, 64, 32, 14);
  for (const [radius, thick, z, colour, material] of [
    [HOLE + 0.16, 0.2, FRONT + 0.02, PALE, 'metal'],
    [HOLE + 0.42, 0.1, FRONT + 0.02, GOLD, 'gold'],
    [HOLE + 0.02, 0.12, FRONT - 0.2, DARK, 'metal'],
  ] as const)
    part.add(material, new TorusGeometry(radius, thick, pick(detail, 10, 6, 4), round), {
      at: [0, MIDDLE + 0.02, z],
      colour,
    });
  // The door stands open beside it on two huge hinges.
  const door = new Part();
  const slab = (
    radius: number,
    thick: number,
    z: number,
    colour: string,
    material: 'metal' | 'gold' = 'metal',
  ) =>
    door.add(material, new CylinderGeometry(radius, radius, thick, round), {
      at: [0, 0, z],
      turn: [Math.PI / 2, 0, 0],
      colour,
    });
  slab(HOLE, 0.55, 0, STEEL);
  slab(HOLE - 0.25, 0.75, -0.02, PALE);
  slab(HOLE - 0.5, 0.86, -0.02, DARK);
  slab(1.15, 1, 0, STEEL);
  for (const side of [-1, 1]) {
    door.add('gold', new TorusGeometry(HOLE - 0.38, 0.05, pick(detail, 8, 5, 3), round), {
      at: [0, 0, side * 0.42],
      colour: GOLD,
    });
    door.join(poundSign(1.5, GOLD, detail, 'gold'), {
      at: [0, 0, side * 0.53],
      turn: [0, side > 0 ? 0 : Math.PI, 0],
    });
    // Five spokes to spin the lock.
    const wheel = side * 0.62;
    if (detail < 2) {
      door.add('gold', new TorusGeometry(1.35, 0.09, 8, round), {
        at: [0, 0, wheel],
        colour: GOLD,
      });
      for (let spoke = 0; spoke < 5; spoke++) {
        const angle = (spoke / 5) * Math.PI * 2 + 0.3;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        bar(
          door,
          'gold',
          [cos * 1, sin * 1, wheel],
          [cos * 1.75, sin * 1.75, wheel],
          0.07,
          GOLD,
          detail,
        );
        door.add('gloss', new SphereGeometry(0.14, 14, 10), {
          at: [cos * 1.8, sin * 1.8, wheel],
          colour: '#7a2630',
        });
      }
    }
  }
  if (detail < 2)
    for (let bolt = 0; bolt < 16; bolt++) {
      const angle = (bolt / 16) * Math.PI * 2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      bar(
        door,
        'metal',
        [cos * (HOLE - 0.2), sin * (HOLE - 0.2), 0.05],
        [cos * (HOLE + 0.26), sin * (HOLE + 0.26), 0.05],
        0.12,
        '#d3dde2',
        detail,
      );
    }
  part.join(door, { at: [-3.35, MIDDLE + 0.05, FRONT + 2.95], turn: [0, Math.PI / 2 - 0.1, 0] });
  for (const y of [1.4, 4.3]) {
    part.add('metal', rounded([0.7, 0.5, 0.75], 0.1, detail), {
      at: [-3.25, y, FRONT + 0.3],
      colour: DARK,
    });
    part.add('gold', new CylinderGeometry(0.2, 0.2, 0.85, pick(detail, 16, 10, 6)), {
      at: [-3.45, y, FRONT + 0.62],
      colour: GOLD,
    });
  }
  // Deposit boxes from floor to ceiling. Quite a few are already empty.
  const [rows, columns] = [pick(detail, 8, 6, 2), pick(detail, 8, 6, 2)];
  const [tall, long] = [(HIGH - 0.75) / rows, (FRONT - BACK - 1) / columns];
  for (const side of [-1, 1])
    for (let row = 0; row < rows; row++)
      for (let column = 0; column < columns; column++) {
        const open = (row * 5 + column * 3 + side) % 11 === 0;
        const at = [
          side * (HALF - 0.44 - (open ? 0.14 : 0)),
          0.35 + (row + 0.5) * tall,
          BACK + 0.5 + (column + 0.5) * long,
        ] as const;
        part.add(
          'metal',
          soft([open ? 0.36 : 0.1, tall - 0.07, long - 0.07], 0.03, detail === 0 ? 1 : detail),
          {
            at,
            colour: (row + column) % 2 ? '#8494a0' : '#93a3ae',
            vary: 0.06,
          },
        );
        if (detail < 2)
          part.add('gold', new CylinderGeometry(0.06, 0.06, 0.05, 8), {
            at: [at[0] - side * (open ? 0.2 : 0.07), at[1], at[2]],
            turn: [0, 0, Math.PI / 2],
            colour: GOLD,
          });
      }
  for (const x of [-2.6, 2.6])
    part.box('glow', [0.22, 0.06, 5.4], {
      at: [x, HIGH - 0.24, (FRONT + BACK) / 2],
      colour: '#ffe9a8',
    });
  coins(part, [-3.35, 0.2, -3.9], 1.15, 1.5, 150, detail);
  coins(part, [3.4, 0.2, -0.9], 1, 1.2, 120, detail);
  goldBars(part, [3.35, 0.2, -2.9], 5, 0, detail, 1.15);
  goldBars(part, [3.35, 0.2, -4.2], 4, 0.1, detail, 1.15);
  goldBars(part, [-3.4, 0.2, -1.4], 5, 0, detail, 1.15);
  part.join(sack(detail), { at: [-3.2, 0.2, -2.5], size: 1.2, turn: [0, 1.3, 0] });
  part.join(sack(detail), { at: [3.1, 0.2, 0.15], size: 1, turn: [0, -1, 0] });
  // What was the back wall, and a trail of coins from it.
  for (let index = 0; index < pick(detail, 16, 9, 4); index++) {
    const side = index % 2 ? 1 : -1;
    part.add('metal', soft([0.5 + random() * 0.6, 0.08, 0.4 + random() * 0.5], 0.02, detail), {
      at: [side * (2 + random() * 2.6), 0.2 + random() * 0.12, BACK - 0.12 - random() * 0.22],
      turn: [random() * 0.6, random() * 3, random() * 0.6],
      colour: STEEL,
      vary: 0.12,
    });
  }
  // The man himself, on top of the safe with the best of it.
  const thief = new Part();
  striped(
    thief,
    [
      [0, 0.62, 0],
      [0, 1.42, 0.02],
    ],
    0.36,
    7,
    detail,
  );
  thief.join(burglarHead(detail), { at: [0, 1.78, -0.03], size: 1.25 });
  arm(thief, [-0.3, 1.25, 0], [-0.72, 1.45, 0.1], [-0.55, 1.9, 0.3], 0.13, detail);
  arm(thief, [0.3, 1.25, 0], [0.75, 1.05, -0.2], [0.62, 1.2, -0.66], 0.13, detail);
  thief.join(sack(detail), { at: [-0.55, 1.42, 0.62], size: 1.1, turn: [0.35, 0, 0] });
  for (const side of [-1, 1]) {
    bar(thief, 'matte', [side * 0.17, 0.75, 0], [side * 0.2, 0.12, -0.05], 0.15, '#2b333c', detail);
    thief.add('gloss', rounded([0.24, 0.18, 0.46], 0.07, detail), {
      at: [side * 0.21, 0.09, -0.12],
      colour: '#6a4630',
    });
  }
  bar(thief, 'metal', [0.62, 1.2, -0.62], [0.62, 1.24, -1], 0.06, '#c23b32', detail);
  thief.add('bulb', new CylinderGeometry(0.1, 0.07, 0.14, pick(detail, 14, 8, 5)), {
    at: [0.62, 1.25, -1.05],
    turn: [-Math.PI / 2, 0, 0],
    colour: '#fff2b8',
  });
  part.join(thief, { at: [2.4, HIGH + 0.2, FRONT - 1.7], turn: [0, Math.PI + 0.35, 0], size: 1.5 });
  goldBars(part, [-2.6, HIGH + 0.2, -1], 4, 0.4, detail, 1.2);
  coins(part, [-0.4, HIGH + 0.2, -2.6], 1.1, 0.8, 90, detail);
  part.join(sack(detail), { at: [-2.2, HIGH + 0.2, -3.4], size: 1.4, turn: [0, 0.8, 0] });
  // An alarm bell and a red lamp that have not gone off.
  part.add('metal', new CylinderGeometry(0.55, 0.55, 0.12, pick(detail, 28, 14, 7)), {
    at: [3.6, 6, FRONT + 0.1],
    turn: [Math.PI / 2, 0, 0],
    colour: DARK,
  });
  part.add(
    'gloss',
    new SphereGeometry(
      0.46,
      pick(detail, 24, 12, 7),
      pick(detail, 12, 7, 4),
      0,
      Math.PI * 2,
      0,
      Math.PI / 2,
    ),
    {
      at: [3.6, 6, FRONT + 0.14],
      turn: [Math.PI / 2, 0, 0],
      size: [1, 0.7, 1],
      colour: '#c23b32',
    },
  );
  part.add('glow', new SphereGeometry(0.2, 14, 10), {
    at: [-3.7, 6.1, FRONT + 0.16],
    colour: '#ff4a3a',
  });
  return part;
}

export default {
  build: (detail) => ({ static: vault(detail) }),
  shading: 0.45,
} satisfies ModelSource;
