import { CylinderGeometry, SphereGeometry } from 'three';
import { block } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, beam, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** Gates of light over a runway, which the train is fired through. The rails are 1 m up. */
const [STEEL, ORANGE, NAVY, YELLOW, PALE] = ['#8f9ba5', '#ee6a24', '#2b3b52', '#f3c02d', '#dfe5e9'];

/** A bar made of thin tubes with crossed pieces between them. */
function truss(
  part: Part,
  from: Point,
  to: Point,
  deep: number,
  along: 'x' | 'z',
  detail: Detail,
): void {
  const shift = (p: Point, by: number): Point =>
    along === 'x' ? [p[0] + by, p[1], p[2]] : [p[0], p[1], p[2] + by];
  for (const by of [-deep, deep])
    bar(part, 'metal', shift(from, by), shift(to, by), 0.06, STEEL, detail);
  if (detail === 2) return;
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const count = Math.round(long / 0.6);
  const at = (index: number): Point =>
    [0, 1, 2].map(
      (axis) =>
        (from[axis] as number) + (((to[axis] as number) - (from[axis] as number)) * index) / count,
    ) as unknown as Point;
  for (let index = 0; index < count; index++) {
    const by = index % 2 ? deep : -deep;
    bar(part, 'metal', shift(at(index), by), shift(at(index + 1), -by), 0.03, STEEL, detail);
  }
}

function build(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [8.8, 0.1, 19.8], { at: [0, 0, 0], colour: '#565d63' }, 2);
  // Chevrons on the ground point the way.
  for (let index = 0; index < pick(detail, 13, 13, 5); index++) {
    const z = 9 - index * pick(detail, 1.45, 1.45, 4);
    for (const side of [-1, 1]) {
      part.box('gloss', [1.0, 0.02, 0.26], {
        at: [side * 1.95, 0.06, z],
        turn: [0, side * -0.6, 0],
        colour: YELLOW,
      });
    }
  }
  const gates = [8.6, 5.4, 2.4, -0.4, -3.0, -5.4, -7.6, -9.4];
  gates.forEach((z, index) => {
    const height = 6.2;
    for (const side of [-1, 1]) {
      truss(part, [side * 3.2, 0, z], [side * 3.2, height, z], 0.16, 'x', detail);
      block(part, 'gloss', [0.8, 0.3, 0.6], [side * 3.2, 0.15, z], NAVY, detail);
      // Bars of light, each gate a little hotter than the one before.
      block(
        part,
        'glow',
        [0.09, 4.2, 0.12],
        [side * 2.93, 2.9, z],
        index < 3 ? '#ffd35a' : index < 6 ? '#ff9a3a' : '#ff5a1f',
        detail,
      );
    }
    truss(part, [-3.2, height, z], [3.2, height, z], 0.16, 'z', detail);
    block(
      part,
      'glow',
      [4.8, 0.09, 0.12],
      [0, 5.85, z],
      index < 3 ? '#ffd35a' : index < 6 ? '#ff9a3a' : '#ff5a1f',
      detail,
    );
    if (index % 2 === 0)
      block(
        part,
        'gloss',
        [1.5, 0.5, 0.12],
        [0, height + 0.42, z],
        index % 4 ? NAVY : ORANGE,
        detail,
      );
  });
  for (const side of [-1, 1]) {
    for (const y of [2.0, 6.35])
      bar(part, 'metal', [side * 3.35, y, 8.6], [side * 3.35, y, -9.4], 0.07, ORANGE, detail);
    // Two rows of runway lights.
    for (let light = 0; light < pick(detail, 20, 20, 0); light++) {
      part.add('glow', new SphereGeometry(0.09, 10, 6), {
        at: [side * 2.7, 0.1, 9.5 - light],
        size: [1, 0.7, 1],
        colour: light % 5 ? '#ffffff' : '#5ad0ff',
      });
    }
    // Swept fins at the far end, like the tail of a jet.
    const fin = polygon([
      [-9.6, 0],
      [-5.2, 0],
      [-7.6, 6.9],
      [-9.4, 7.2],
    ]);
    part.add('gloss', cutout(fin, 0.16, detail), {
      at: [side * 3.95 + 0.08, 0.05, 0],
      turn: [0, -Math.PI / 2, 0],
      colour: (_x, y) => (y > 4.6 ? ORANGE : y > 4.1 ? PALE : NAVY),
    });
    // Tanks of fuel, tied down behind the first gates.
    for (const z of [6.9, 3.9]) {
      part.add('gloss', new CylinderGeometry(0.42, 0.42, 1.7, pick(detail, 26, 14, 8)), {
        at: [side * 3.95, 1.15, z],
        colour: PALE,
      });
      part.add('gloss', new SphereGeometry(0.42, pick(detail, 26, 14, 8), pick(detail, 12, 7, 4)), {
        at: [side * 3.95, 2.0, z],
        size: [1, 0.6, 1],
        colour: ORANGE,
      });
      if (detail < 2) {
        for (const y of [0.6, 1.55])
          part.add('metal', new CylinderGeometry(0.45, 0.45, 0.07, 26), {
            at: [side * 3.95, y, z],
            colour: NAVY,
          });
        bar(part, 'metal', [side * 3.95, 2.2, z], [side * 3.4, 2.4, z], 0.05, STEEL, detail);
      }
    }
  }
  // A look-out cabin beside the runway, with a light on its roof.
  const [x, z] = [3.85, 0.9];
  for (const dz of [-0.55, 0.55])
    beam(part, [x + 0.2, 0, z + dz], [x + 0.2, 3.6, z + dz], 0.12, STEEL);
  block(part, 'gloss', [1.1, 0.7, 1.9], [x + 0.05, 3.95, z], ORANGE, detail);
  block(part, 'glass', [1.05, 0.65, 1.8], [x + 0.05, 4.6, z], '#3b566b', detail);
  block(part, 'gloss', [1.25, 0.14, 2.1], [x + 0.02, 5.0, z], PALE, detail);
  part.add(
    'metal',
    lathe(
      [
        [0.16, 0],
        [0.12, 0.1],
        [0.03, 0.2],
        [0.02, 1.3],
        [0, 1.3],
      ],
      10,
    ),
    { at: [x + 0.1, 5.05, z], colour: PAINT.iron },
  );
  part.add('glow', new SphereGeometry(0.11, 12, 8), { at: [x + 0.1, 6.4, z], colour: '#ff5a3a' });
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
