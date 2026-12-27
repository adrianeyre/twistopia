import { CylinderGeometry, SphereGeometry } from 'three';
import { block } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { bar, bulb } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { carve, limb, sculpt, slab } from '../kit/sculpt.ts';

/** A green hill from a toy railway, with a tunnel through it. The rails are 2 m up. */
const [GRASS, LIGHT, BRICK, CREAM, BLUE] = ['#6fae4b', '#7bb955', '#c26a4a', '#fbf1d8', '#2d6fd0'];
const [CENTRE, HOLE] = [3.55, 2.2];

/** The brick front of the tunnel, with a ring of bricks round the hole. */
function portal(part: Part, z: number, facing: number, detail: Detail): void {
  const out = z + facing * 0.12;
  const count = pick(detail, 25, 25, 13);
  for (let index = 0; index < count; index++) {
    const angle = -0.35 + (index / (count - 1)) * (Math.PI + 0.7);
    const isKey = index === (count - 1) / 2;
    const at = HOLE + 0.27;
    part.box('matte', [isKey ? 0.72 : 0.54, (Math.PI * at * 1.22) / count - 0.02, 0.5], {
      at: [Math.cos(angle) * at, CENTRE + Math.sin(angle) * at, out],
      turn: [0, 0, angle],
      colour: isKey ? CREAM : BRICK,
      vary: 0.14,
    });
  }
  // Walls step down from the arch to the ground on both sides.
  const rows = pick(detail, 16, 8, 1);
  for (const side of [-1, 1]) {
    for (let row = 0; row < rows; row++) {
      const y = ((row + 0.5) * 4.6) / rows;
      const inner =
        Math.abs(y - CENTRE) < HOLE + 0.5
          ? Math.sqrt(Math.max(0, (HOLE + 0.5) ** 2 - (y - CENTRE) ** 2))
          : 0;
      const outer = 4.5 - y * 0.22;
      const start = y < 1.2 ? 0 : inner;
      const across = pick(detail, Math.max(1, Math.round((outer - start) / 0.6)), 2, 1);
      for (let index = 0; index < across; index++) {
        const wide = (outer - start) / across;
        part.box(
          'matte',
          [wide - (detail === 0 ? 0.015 : 0), 4.6 / rows - (detail === 0 ? 0.014 : 0), 0.34],
          {
            at: [side * (start + (index + 0.5) * wide), y, z],
            colour: BRICK,
            vary: 0.13,
          },
        );
      }
    }
    block(part, 'matte', [0.62, 0.2, 0.6], [side * 3.5, 4.7, z], CREAM, detail);
    part.add('gloss', new SphereGeometry(0.26, 16, 10), {
      at: [side * 3.5, 5.02, z],
      colour: BLUE,
    });
  }
  if (detail === 2) return;
  for (let light = 0; light < 13; light++) {
    const angle = (light / 12) * Math.PI;
    bulb(
      part,
      [
        Math.cos(angle) * (HOLE + 0.7),
        CENTRE + Math.sin(angle) * (HOLE + 0.7),
        out + facing * 0.12,
      ],
      0.07,
      detail,
    );
  }
}

function tree(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  part.add('wood', new CylinderGeometry(0.08 * size, 0.12 * size, 0.7 * size, 8), {
    at: [x, y + 0.3 * size, z],
    colour: '#8a5a34',
  });
  part.add(
    'leaf',
    clump(
      [0.5 * size, 0.55 * size, 0.5 * size],
      pick(detail, 14, 9, 6),
      pick(detail, 10, 6, 4),
      0.12,
    ),
    { at: [x, y + 1.0 * size, z], colour: '#4c8f3a', vary: 0.12 },
  );
  if (detail === 2) return;
  for (let fruit = 0; fruit < 7; fruit++) {
    const angle = fruit * 2.4;
    part.add('gloss', new SphereGeometry(0.06 * size, 8, 6), {
      at: [
        x + Math.cos(angle) * 0.47 * size,
        y + (0.8 + (fruit % 3) * 0.2) * size,
        z + Math.sin(angle) * 0.47 * size,
      ],
      colour: '#e23b32',
    });
  }
}

function build(detail: Detail): Part {
  const part = new Part();
  const lumps = (x: number, z: number) =>
    Math.sin(x * 1.1 + 0.6) * 0.22 + Math.sin(z * 1.3 + x * 0.7) * 0.2;
  const mound = slab([0, 1.3, 0], [5.7, 5.1, 5.05], 2.6);
  const hill = carve(
    0.05,
    (x, y, z) => mound(x, y - lumps(x, z) * Math.max(0, Math.min(1, y / 4)), z),
    limb([0, CENTRE, -9], [0, CENTRE, 9], HOLE),
  );
  part.add(
    'matte',
    sculpt(
      hill,
      [-5.95, -0.2, -5.3],
      [5.95, 7.0, 5.3],
      pick(detail, 0.17, 0.34, 0.7),
      (x, y, z) => {
        if (Math.hypot(x, y - CENTRE) < HOLE + 0.12) return '#8b6a4d';
        return Math.sin(y * 7 + lumps(x, z) * 6) > 0.1 ? GRASS : LIGHT;
      },
    ),
  );
  portal(part, 4.9, 1, detail);
  portal(part, -4.9, -1, detail);
  // A village on top: a house, a church and some trees.
  const top = (x: number, z: number) => 6.35 + lumps(x, z);
  const house = (x: number, z: number, turn: number, roof: string) => {
    const home = new Part();
    block(home, 'matte', [0.9, 0.6, 0.7], [0, 0.3, 0], CREAM, detail);
    home.add(
      'gloss',
      cutout(
        polygon([
          [-0.44, 0.58],
          [0.44, 0.58],
          [0, 1.0],
        ]),
        1.0,
        detail,
      ),
      { at: [-0.5, 0, 0], turn: [0, Math.PI / 2, 0], colour: roof },
    );
    for (const dx of [-0.26, 0.26])
      block(home, 'glow', [0.17, 0.2, 0.04], [dx, 0.36, 0.35], '#ffd98a', detail);
    block(home, 'gloss', [0.17, 0.36, 0.04], [0, 0.2, 0.35], BLUE, detail);
    block(home, 'matte', [0.14, 0.34, 0.14], [0.28, 0.98, 0], BRICK, detail);
    part.join(home, { at: [x, top(x, z) - 0.08, z], turn: [0, turn, 0] });
  };
  house(-1.7, 1.5, 0.3, '#d63a31');
  house(1.6, 1.9, -0.4, '#2d6fd0');
  house(2.0, -1.4, -0.8, '#d63a31');
  const church = new Part();
  block(church, 'matte', [0.6, 1.0, 0.6], [0, 0.5, 0], CREAM, detail);
  church.add('gloss', new CylinderGeometry(0, 0.5, 0.62, 4), {
    at: [0, 1.28, 0],
    turn: [0, Math.PI / 4, 0],
    colour: BLUE,
  });
  block(church, 'matte', [0.6, 0.6, 1.0], [0, 0.3, -0.75], CREAM, detail);
  church.add(
    'gloss',
    cutout(
      polygon([
        [-0.38, 0.58],
        [0.38, 0.58],
        [0, 0.95],
      ]),
      1.05,
      detail,
    ),
    { at: [0, 0, -1.28], colour: '#d63a31' },
  );
  block(church, 'glow', [0.16, 0.24, 0.04], [0, 0.72, 0.3], '#ffd98a', detail);
  part.join(church, { at: [-0.2, top(-0.2, -0.4) - 0.1, -0.3] });
  for (const [x, z, size] of [
    [-3.0, -1.2, 1.0],
    [-2.3, -2.4, 0.8],
    [0.9, -2.9, 0.75],
    [3.2, 0.3, 0.95],
    [-3.1, 0.8, 0.8],
  ] as const)
    tree(part, [x, top(x, z) - 0.3, z], size, detail);
  if (detail < 2) {
    // Sheep on the slopes, and flowers.
    for (const [x, y, z, turn] of [
      [4.9, 4.4, 1.2, 0.5],
      [5.35, 3.1, -1.6, 2.2],
      [-4.95, 4.3, 1.9, 3.6],
      [-5.4, 3.0, -1.4, 5],
    ] as const) {
      const sheep = new Part();
      sheep.add('cloth', clump([0.24, 0.2, 0.32], 14, 9, 0.18), {
        at: [0, 0.32, 0],
        colour: '#fbf8ef',
      });
      sheep.add('gloss', new SphereGeometry(0.11, 12, 8), {
        at: [0, 0.4, 0.32],
        size: [0.85, 1.1, 1.1],
        colour: '#2c2a2b',
      });
      for (const dx of [-0.12, 0.12])
        for (const dz of [-0.16, 0.16])
          bar(sheep, 'gloss', [dx, -0.1, dz], [dx, 0.24, dz], 0.03, '#2c2a2b', detail);
      part.join(sheep, { at: [x, y, z], turn: [0, turn, 0] });
    }
    for (let flower = 0; flower < 40; flower++) {
      const [x, z] = [((flower * 0.618) % 1) * 6 - 3, ((flower * 0.382) % 1) * 5 - 2.5];
      part.add('gloss', new SphereGeometry(0.07, 8, 5), {
        at: [x, top(x, z) + 0.06, z],
        size: [1, 0.6, 1],
        colour: ['#ffffff', '#f7c531', '#f28ab8'][flower % 3] as string,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.55,
} satisfies ModelSource;
