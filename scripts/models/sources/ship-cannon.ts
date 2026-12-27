import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, barrel, lathe, planks, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { crisp } from '../kit/plants.ts';
import { coil, rope } from '../kit/wild.ts';

/** A cannon that points along +Z, on the stepped carriage of a warship. */

const [IRON, RED] = ['#2d2f33', '#8a2f22'];

function gun(detail: Detail): Part {
  const part = new Part();
  // Turned about its own length: a round knob behind, bands, then a flared mouth.
  const profile: [number, number][] = [
    [0, -0.98],
    [0.055, -0.95],
    [0.075, -0.89],
    [0.05, -0.83],
    [0.1, -0.8],
    [0.2, -0.76],
    [0.225, -0.72],
    [0.225, -0.66],
    [0.2, -0.64],
    [0.195, -0.25],
    [0.212, -0.24],
    [0.212, -0.18],
    [0.185, -0.16],
    [0.17, 0.2],
    [0.184, 0.21],
    [0.184, 0.26],
    [0.162, 0.27],
    [0.142, 0.78],
    [0.15, 0.8],
    [0.19, 0.92],
    [0.19, 0.97],
    [0.115, 0.985],
    [0.1, 0.96],
    [0.095, 0.7],
    [0, 0.7],
  ];
  part.add(
    'metal',
    lathe(detail === 0 ? crisp(profile, 0.008) : profile, pick(detail, 30, 16, 8)),
    {
      turn: [Math.PI / 2, 0, 0],
      colour: (_x, _y, z) => (z > 0.69 && z < 0.94 ? '#141517' : IRON),
    },
  );
  bar(part, 'metal', [-0.34, -0.02, -0.05], [0.34, -0.02, -0.05], 0.06, IRON, detail);
  if (detail === 2) return part;
  for (const z of [-0.69, -0.21, 0.235]) {
    part.add(
      'gold',
      new TorusGeometry(
        z < -0.5 ? 0.228 : z < 0 ? 0.214 : 0.187,
        0.012,
        6,
        pick(detail, 30, 16, 0),
      ),
      {
        at: [0, 0, z],
        colour: PAINT.brass,
      },
    );
  }
  // The touch hole, and two dolphins to lift the gun by.
  part.add('gold', new CylinderGeometry(0.025, 0.03, 0.04, 10), {
    at: [0, 0.21, -0.56],
    colour: PAINT.brass,
  });
  for (const x of [-0.07, 0.07]) {
    part.add('metal', new TorusGeometry(0.06, 0.018, 6, pick(detail, 14, 8, 0), Math.PI), {
      at: [x, 0.18, 0.02],
      turn: [0, Math.PI / 2, 0],
      colour: IRON,
    });
  }
  return part;
}

function cannon(detail: Detail): Part {
  const part = new Part();
  planks(part, [0, 0.1, 0], [2.5, 2.5], '#9a7048', detail);
  // Two cheeks with steps cut in them, joined by an axle at each end.
  const cheek = cutout(
    polygon([
      [-0.78, 0.2],
      [0.62, 0.2],
      [0.62, 0.62],
      [0.2, 0.68],
      [0.1, 0.66],
      [-0.12, 0.52],
      [-0.34, 0.52],
      [-0.34, 0.42],
      [-0.56, 0.42],
      [-0.56, 0.32],
      [-0.78, 0.32],
    ]),
    0.1,
    detail,
  );
  for (const x of [-0.24, 0.24]) {
    part.add('wood', cheek, { at: [x - 0.05, 0.1, 0], turn: [0, -Math.PI / 2, 0], colour: RED });
  }
  part.box('wood', [0.4, 0.1, 1.1], { at: [0, 0.4, -0.1], colour: '#6b241a' });
  for (const z of [-0.6, 0.42]) {
    bar(part, 'wood', [-0.48, 0.28, z], [0.48, 0.28, z], 0.055, PAINT.darkOak, detail);
    for (const x of [-0.42, 0.42]) {
      part.add('wood', new CylinderGeometry(0.185, 0.185, 0.11, pick(detail, 26, 14, 8)), {
        at: [x, 0.285, z],
        turn: [0, 0, Math.PI / 2],
        colour: '#a0713f',
      });
      if (detail === 2) continue;
      part.add('metal', new CylinderGeometry(0.19, 0.19, 0.045, pick(detail, 26, 14, 0), 1, true), {
        at: [x, 0.285, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.iron,
      });
      part.add('metal', new CylinderGeometry(0.05, 0.05, 0.16, pick(detail, 14, 8, 0)), {
        at: [x, 0.285, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.iron,
      });
    }
  }
  part.join(gun(detail), { at: [0, 0.84, 0.12], turn: [-0.13, 0, 0], size: 1.12 });
  if (detail < 2) {
    // Iron straps hold the gun down, and a wedge sets how high it points.
    for (const x of [-0.29, 0.29]) {
      part.add('metal', new TorusGeometry(0.09, 0.02, 6, pick(detail, 14, 8, 0), Math.PI), {
        at: [x, 0.78, 0.08],
        turn: [0, Math.PI / 2, 0],
        colour: PAINT.iron,
      });
    }
    part.add('wood', rounded([0.16, 0.1, 0.36], 0.02, detail), {
      at: [0, 0.56, -0.48],
      turn: [0.2, 0, 0],
      colour: PAINT.pine,
    });
    rope(
      part,
      [
        [-0.32, 0.42, -0.2],
        [-0.62, 0.22, -0.55],
        [-0.4, 0.13, -1.02],
        [0.1, 0.13, -1.1],
        [0.5, 0.15, -0.95],
        [0.6, 0.24, -0.5],
        [0.32, 0.42, -0.2],
      ],
      0.026,
      detail,
    );
  }
  // Shot stacked in a pyramid, on a brass tray.
  const [px, pz, size] = [0.92, 0.62, 0.115];
  part.box('gold', [0.72, 0.03, 0.72], { at: [px, 0.115, pz], colour: PAINT.brass });
  for (let layer = 0; layer < 3; layer++) {
    const wide = 3 - layer;
    for (let index = 0; index < wide * wide; index++) {
      if (detail === 2 && layer === 0 && index === 4) continue;
      part.add('metal', new SphereGeometry(size, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
        at: [
          px + ((index % wide) - (wide - 1) / 2) * size * 2,
          0.13 + size + layer * size * 1.42,
          pz + (Math.floor(index / wide) - (wide - 1) / 2) * size * 2,
        ],
        colour: '#3a3d42',
      });
    }
  }
  barrel(part, [-0.95, 0.1, -0.55], 0.85, detail);
  coil(part, [-0.92, 0.1, 0.55], 0.23, 0.034, detail);
  // The brush that cleans it, laid across the deck.
  bar(part, 'wood', [0.85, 0.16, -1.05], [0.95, 0.16, 0.1], 0.022, PAINT.pine, detail);
  part.add('cloth', new CylinderGeometry(0.06, 0.06, 0.22, pick(detail, 14, 8, 5)), {
    at: [0.84, 0.17, -1.1],
    turn: [Math.PI / 2, 0, -0.09],
    colour: '#e6dcc4',
  });
  return part;
}

export default {
  build: (detail) => ({ static: cannon(detail) }),
  shading: 0.45,
} satisfies ModelSource;
