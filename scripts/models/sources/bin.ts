import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { circle, cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, finial, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A cast-iron litter bin with a domed lid, and an opening on each side. */
const GREEN = '#1f5b46';
const LIGHT = '#2f7a5d';
const Z = 1;

function bin(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 30, 14, 8);
  const at = (height: number) => [0, height, Z] as const;
  const turned = (
    material: 'gloss' | 'metal' | 'gold',
    points: [number, number][],
    colour: string,
  ) => part.add(material, lathe(points, sides), { at: at(0), colour });
  turned(
    'metal',
    [
      [0.29, 0],
      [0.29, 0.05],
      [0.255, 0.075],
      [0.25, 0.1],
    ],
    PAINT.iron,
  );
  turned(
    'gloss',
    [
      [0.25, 0.09],
      [0.262, 0.3],
      [0.282, 0.68],
      [0.28, 0.7],
      [0.2, 0.7],
      [0.2, 0.6],
      [0, 0.6],
    ],
    GREEN,
  );
  // Black inside, seen through the openings below the lid.
  part.add('matte', new CylinderGeometry(0.2, 0.2, 0.24, pick(detail, 20, 12, 6), 1, true), {
    at: at(0.8),
    colour: '#141a18',
  });
  turned(
    'gloss',
    [
      [0.2, 0.895],
      [0.305, 0.895],
      [0.315, 0.91],
      [0.305, 0.935],
      [0.285, 0.95],
      [0.25, 1.0],
      [0.18, 1.045],
      [0.09, 1.068],
      [0, 1.072],
    ],
    LIGHT,
  );
  if (detail === 2) {
    for (const side of [-1, 1]) {
      part.box('gloss', [0.1, 0.24, 0.5], { at: [side * 0.21, 0.8, Z], colour: GREEN });
    }
    return part;
  }
  finial(part, at(1.062), 0.05, detail);
  // Upright ribs round the body.
  const ribs = pick(detail, 20, 12, 0);
  for (let index = 0; index < ribs; index++) {
    const angle = ((index + 0.5) / ribs) * Math.PI * 2;
    part.add('gloss', new CylinderGeometry(0.016, 0.014, 0.5, pick(detail, 6, 4, 0), 1, true), {
      at: [Math.sin(angle) * 0.271, 0.39, Z + Math.cos(angle) * 0.271],
      turn: [0.045 * Math.cos(angle), 0, -0.045 * Math.sin(angle)],
      colour: LIGHT,
    });
  }
  const bands = [
    [0.13, 0.256],
    [0.645, 0.284],
    [0.695, 0.283],
    [0.905, 0.309],
  ] as const;
  for (const [height, radius] of bands) {
    part.add('gold', new TorusGeometry(radius, 0.013, pick(detail, 6, 4, 0), sides), {
      at: at(height),
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  }
  // Four curved pillars hold up the lid, with a rolled lip below each opening.
  for (let index = 0; index < 4; index++) {
    const angle = (index + 0.5) * (Math.PI / 2);
    const width = 0.62;
    part.add(
      'gloss',
      new CylinderGeometry(
        0.268,
        0.268,
        0.22,
        pick(detail, 8, 4, 0),
        1,
        true,
        angle - width / 2,
        width,
      ),
      { at: at(0.8), colour: GREEN },
    );
    for (const side of [-1, 1]) {
      const edge = angle + (side * width) / 2;
      part.add('gloss', soft([0.02, 0.22, 0.075], 0.006, detail), {
        at: [Math.sin(edge) * 0.235, 0.8, Z + Math.cos(edge) * 0.235],
        turn: [0, edge, 0],
        colour: LIGHT,
      });
    }
    part.add('gold', new SphereGeometry(0.022, pick(detail, 10, 6, 0), pick(detail, 7, 4, 0)), {
      at: [Math.sin(angle) * 0.268, 0.8, Z + Math.cos(angle) * 0.268],
      size: [1, 1, 1],
      colour: PAINT.gold,
    });
  }
  // A round sign on the front: paper falling into a bin.
  part.add('gloss', cutout(circle(0, 0, 0.115), 0.03, detail, pick(detail, 18, 9, 0)), {
    at: [0, 0.4, Z + 0.268],
    colour: PAINT.gold,
  });
  part.add('gloss', cutout(circle(0, 0, 0.1), 0.006, detail, pick(detail, 18, 9, 0)), {
    at: [0, 0.4, Z + 0.297],
    colour: PAINT.white,
  });
  const ink = (shape: Parameters<typeof cutout>[0]) =>
    part.add('gloss', cutout(shape, 0.005, detail), { at: [0, 0.4, Z + 0.302], colour: GREEN });
  ink(
    polygon([
      [-0.045, 0.002],
      [-0.034, -0.068],
      [0.034, -0.068],
      [0.045, 0.002],
    ]),
  );
  ink(
    polygon([
      [-0.02, 0.028],
      [0.008, 0.02],
      [0.02, 0.05],
      [-0.01, 0.062],
    ]),
  );
  return part;
}

export default {
  build: (detail) => ({ static: bin(detail) }),
  shading: 0.5,
} satisfies ModelSource;
