import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { bar, tube, twistedPole } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, polar } from '../kit/round.ts';
import { faceted } from '../kit/scenery.ts';
import { GOLDEN } from '../kit/shows.ts';
import type { Point } from '../kit/shows.ts';
import { IRON, flames, masonry, shield } from '../kit/zones.ts';

const BOWL = 2.62;

function brazier(detail: Detail): Part {
  const part = new Part();
  masonry(
    part,
    { radius: (y) => 0.44 - y * 0.12, from: 0, to: 0.44, rows: 2, stones: 9, thick: 0.18 },
    detail,
  );
  const sides = pick(detail, 28, 14, 8);
  part.add('matte', new CylinderGeometry(0.4, 0.43, 0.08, sides), {
    at: [0, 0.46, 0],
    colour: '#c2b9a5',
  });
  // Wrought iron: a twisted pole, with four scrolls to steady it.
  part.add('metal', twistedPole(2.02, 0.06, detail), { at: [0, 1.5, 0], colour: IRON });
  for (const [y, radius] of [
    [0.52, 0.13],
    [1.42, 0.092],
    [2.42, 0.1],
  ] as const)
    part.add('metal', new SphereGeometry(radius, pick(detail, 16, 9, 5), pick(detail, 10, 6, 4)), {
      at: [0, y, 0],
      size: [1, 0.55, 1],
      colour: '#4a4d54',
    });
  around(4, (angle) => {
    const at = (out: number, y: number) => polar(angle, out, y);
    const scroll: Point[] = [
      at(0.3, 0.5),
      at(0.33, 0.62),
      at(0.22, 0.78),
      at(0.09, 1.0),
      at(0.08, 1.2),
    ];
    if (detail < 2) scroll.push(at(0.15, 1.3), at(0.21, 1.23), at(0.17, 1.15), at(0.13, 1.19));
    part.add('metal', tube(scroll, 0.019, detail), { colour: IRON });
    const claw: Point[] = [at(0.06, 2.3), at(0.2, 2.4), at(0.3, BOWL - 0.04), at(0.3, BOWL + 0.1)];
    part.add('metal', tube(claw, 0.02, detail), { colour: IRON });
  });
  // The basket, with fire showing between its bars.
  part.add('metal', new CylinderGeometry(0.34, 0.22, 0.12, sides), {
    at: [0, BOWL - 0.05, 0],
    colour: IRON,
  });
  part.add('glow', new CylinderGeometry(0.31, 0.27, 0.2, sides), {
    at: [0, BOWL + 0.1, 0],
    colour: '#d8431a',
  });
  for (const [y, radius] of [
    [BOWL + 0.03, 0.335],
    [BOWL + 0.32, 0.4],
  ] as const)
    part.add('metal', new TorusGeometry(radius, 0.022, pick(detail, 8, 5, 3), sides), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: IRON,
    });
  around(pick(detail, 10, 10, 5), (angle) => {
    const tip = polar(angle, 0.44, BOWL + 0.46);
    bar(part, 'metal', polar(angle, 0.33, BOWL), tip, 0.015, IRON, detail);
    if (detail < 2)
      part.add('metal', new SphereGeometry(0.028, 8, 6), { at: tip, colour: '#5a5d66' });
  });
  for (let index = 0; index < pick(detail, 16, 9, 0); index++) {
    const out = 0.29 * Math.sqrt((index + 0.5) / 16);
    part.add(index % 3 ? 'matte' : 'glow', faceted(new SphereGeometry(0.085, 6, 4)), {
      at: polar(index * GOLDEN, out, BOWL + 0.23 - out * 0.12),
      turn: [index, index * 2, 0],
      colour: index % 3 ? '#2c2523' : '#ff7a2c',
    });
  }
  flames(part, [0, BOWL + 0.22, 0], 0.42, detail);
  shield(part, [0, 1.72, 0.075], 0.34, ['#b3242a', '#f0c14b'], detail);
  return part;
}

export default {
  build: (detail) => ({ static: brazier(detail) }),
  shading: 0.4,
} satisfies ModelSource;
