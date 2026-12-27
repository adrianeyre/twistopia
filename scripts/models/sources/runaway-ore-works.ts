import { CylinderGeometry, SphereGeometry } from 'three';
import { block } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, beam, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

/**
 * A works that crushes ore, standing on legs over the track. The rails are 1.7 m up and lean to
 * the right as they leave, so the way through is tall and wide.
 */
const [IRON, GREEN, RUST, YELLOW, ORE] = ['#3b4247', '#2f5a48', '#9a5a38', '#e3a92c', '#5d5148'];
const FLOOR = 5.5;

function gear(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  teeth: number,
  turn: number,
  colour: string,
  detail: Detail,
): void {
  const edge: Flat[] = Array.from({ length: teeth * 4 }, (_, index) => {
    const angle = (index / (teeth * 4)) * Math.PI * 2 + turn;
    const out = index % 4 < 2 ? radius : radius * 0.86;
    return [Math.cos(angle) * out, Math.sin(angle) * out];
  });
  part.add('metal', cutout(polygon(edge), 0.22, detail), { at: [x, y, z - 0.11], colour });
  part.add(
    'metal',
    new CylinderGeometry(radius * 0.2, radius * 0.24, 0.5, pick(detail, 22, 12, 7)),
    { at: [x, y, z], turn: [Math.PI / 2, 0, 0], colour: YELLOW },
  );
  if (detail === 2) return;
  for (let hole = 0; hole < 6; hole++) {
    const angle = (hole / 6) * Math.PI * 2 + turn;
    part.add('metal', new CylinderGeometry(radius * 0.15, radius * 0.15, 0.25, 18), {
      at: [x + Math.cos(angle) * radius * 0.54, y + Math.sin(angle) * radius * 0.54, z],
      turn: [Math.PI / 2, 0, 0],
      colour: IRON,
    });
  }
}

function build(detail: Detail): Part {
  const part = new Part();
  for (const x of [-4.1, 4.1]) {
    for (const z of [-3.4, 0, 3.4]) {
      beam(part, [x, 0, z], [x, FLOOR + 0.1, z], 0.34, GREEN, 0.05);
      block(part, 'matte', [0.8, 0.4, 0.8], [x, 0.15, z], '#8f8a80', detail);
      if (detail < 2) beam(part, [x, FLOOR - 1.1, z], [x * 0.78, FLOOR, z], 0.16, GREEN);
    }
    for (const [from, to] of [
      [-3.4, 0],
      [3.4, 0],
    ] as const) {
      bar(part, 'metal', [x, 0.5, from], [x, 4.6, to], 0.06, IRON, detail);
      bar(part, 'metal', [x, 4.6, from], [x, 0.5, to], 0.06, IRON, detail);
    }
  }
  // The room above the track, with walls of tin sheets.
  part.box('metal', [8.7, 0.3, 7.4], { at: [0, FLOOR + 0.1, 0], colour: IRON }, 1.5);
  const sheets = pick(detail, 34, 17, 5);
  const wallAt = (index: number, count: number): string =>
    (index * 7) % 11 < 4 ? RUST : count % 2 ? '#6d7f76' : '#7d8d85';
  for (const side of [-1, 1]) {
    for (let index = 0; index < sheets; index++) {
      const shift = (index + 0.5) / sheets - 0.5;
      part.box('metal', [8.3 / sheets, 2.5, 0.08 + (index % 2) * 0.05], {
        at: [shift * 8.3, FLOOR + 1.45, side * 3.4],
        colour: wallAt(index, 1),
        vary: 0.08,
      });
      part.box('metal', [0.08 + (index % 2) * 0.05, 2.5, 6.8 / sheets], {
        at: [side * 4.15, FLOOR + 1.45, shift * 6.8],
        colour: wallAt(index + 3, 2),
        vary: 0.08,
      });
    }
    // Lit windows.
    for (let pane = 0; pane < 5; pane++) {
      if (pane !== 2)
        block(
          part,
          'glow',
          [0.85, 0.75, 0.05],
          [-3.2 + pane * 1.6, FLOOR + 1.9, side * 3.5],
          '#ffcf87',
          detail,
        );
      if (detail < 2 && pane !== 2)
        block(
          part,
          'metal',
          [0.06, 0.75, 0.07],
          [-3.2 + pane * 1.6, FLOOR + 1.9, side * 3.52],
          IRON,
          detail,
        );
      if (pane < 4)
        block(
          part,
          'glow',
          [0.05, 0.75, 0.85],
          [side * 4.26, FLOOR + 1.9, -2.4 + pane * 1.6],
          '#ffcf87',
          detail,
        );
    }
    part.box(
      'metal',
      [4.75, 0.1, 7.5],
      { at: [side * 2.18, FLOOR + 3.15, 0], turn: [0, 0, -side * 0.24], colour: RUST },
      1,
    );
  }
  for (const z of [-3.4, 3.4]) {
    part.add(
      'metal',
      cutout(
        polygon([
          [-4.2, FLOOR + 2.65],
          [4.2, FLOOR + 2.65],
          [0, FLOOR + 3.7],
        ]),
        0.1,
        detail,
      ),
      { at: [0, 0, z - 0.05], colour: GREEN },
    );
    // Gears that mesh, on both ends, with a row of warning stripes over the track.
    const out = z + Math.sign(z) * 0.32;
    gear(part, [-1.15, FLOOR + 1.45, out], 1.35, 18, 0, RUST, detail);
    gear(part, [1.02, FLOOR + 1.9, out], 0.95, 13, 0.1, YELLOW, detail);
    gear(part, [2.55, FLOOR + 1.35, out], 0.72, 10, 0, IRON, detail);
    for (let stripe = 0; stripe < pick(detail, 22, 22, 0); stripe++) {
      part.box('gloss', [0.2, 0.34, 0.05], {
        at: [-4.1 + stripe * 0.39, FLOOR + 0.1, z + Math.sign(z) * 0.33],
        turn: [0, 0, 0.6],
        colour: YELLOW,
      });
    }
  }
  // Ore is tipped into the hopper on the roof.
  const hopper = [
    [1.55, 1.7],
    [0.75, 0],
  ] as const;
  for (let side = 0; side < 4; side++) {
    const face = new Part();
    const [[wide, high], [thin]] = hopper;
    face.add(
      'metal',
      cutout(
        polygon([
          [-thin, 0],
          [thin, 0],
          [wide, high],
          [-wide, high],
        ]),
        0.08,
        detail,
      ),
      { turn: [0.44, 0, 0], at: [0, 0, thin], colour: YELLOW },
    );
    part.join(face, { at: [-1.6, FLOOR + 3.3, 0], turn: [0, (side * Math.PI) / 2, 0] });
  }
  for (let lump = 0; lump < pick(detail, 26, 14, 6); lump++) {
    const isGold = lump % 5 === 1;
    const [angle, out] = [lump * 2.4, Math.sqrt(lump / 26) * 1.2];
    part.add(
      isGold ? 'gold' : 'matte',
      clump([0.36, 0.3, 0.34], pick(detail, 9, 7, 5), pick(detail, 6, 5, 4), 0.25),
      {
        at: [-1.6 + Math.cos(angle) * out, FLOOR + 5.0 - out * 0.15, Math.sin(angle) * out],
        colour: isGold ? '#e8b53a' : ORE,
        vary: 0.2,
      },
    );
  }
  // Two chimneys with iron bands.
  for (const [x, z, tall] of [
    [2.7, 1.9, 2.2],
    [2.7, -1.6, 1.7],
  ] as const) {
    part.add(
      'metal',
      lathe(
        [
          [0.42, 0],
          [0.34, tall],
          [0.46, tall + 0.05],
          [0.46, tall + 0.22],
          [0.3, tall + 0.22],
          [0.28, tall - 0.4],
          [0, tall - 0.4],
        ],
        pick(detail, 24, 12, 7),
      ),
      { at: [x, FLOOR + 3.0, z], colour: RUST },
    );
    if (detail < 2)
      for (const y of [0.6, 1.2])
        part.add('metal', new CylinderGeometry(0.43, 0.43, 0.07, 24), {
          at: [x, FLOOR + 3.0 + y, z],
          colour: IRON,
        });
  }
  // A chute brings the crushed ore down to a heap at the side.
  part.add(
    'metal',
    tube(
      [
        [-4.2, FLOOR + 1.0, 1.7],
        [-4.7, FLOOR + 0.6, 1.7],
        [-4.62, 2.2, 1.7],
      ],
      0.24,
      detail,
    ),
    { colour: RUST },
  );
  part.add(
    'matte',
    clump([0.62, 1.2, 1.3], pick(detail, 18, 10, 6), pick(detail, 10, 6, 4), 0.14),
    { at: [-4.3, 0.1, 1.7], colour: ORE },
  );
  if (detail < 2) {
    for (const z of [-2.9, -1, 1, 2.9]) {
      for (const x of [-2.9, 2.9]) {
        part.add(
          'metal',
          lathe(
            [
              [0.05, 0.24],
              [0.3, 0.02],
              [0.28, 0],
              [0, 0.18],
            ],
            18,
          ),
          { at: [x, FLOOR - 0.32, z], colour: GREEN },
        );
        part.add('bulb', new SphereGeometry(0.12, 12, 8), {
          at: [x, FLOOR - 0.28, z],
          colour: PAINT.bulb,
        });
      }
    }
    for (const [x, z] of [
      [-4.0, -1.8],
      [4.1, 1.7],
      [4.0, -1.7],
    ] as const) {
      part.add('wood', rounded([0.8, 0.8, 0.9], 0.04, detail), {
        at: [x, 0.42, z],
        colour: '#8a6a45',
      });
      part.add('wood', rounded([0.5, 0.5, 0.55], 0.04, detail), {
        at: [x, 1.07, z],
        turn: [0, 0.4, 0],
        colour: '#75593a',
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.6,
} satisfies ModelSource;
