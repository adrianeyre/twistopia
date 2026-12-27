import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, polar } from '../kit/round.ts';
import { making } from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';
import { bolts } from '../kit/zones.ts';

const [WHITE, DARK, ORANGE, STEEL] = ['#eceff5', '#3a4156', '#ff7a35', '#8d95a8'];
const RADIUS = 1.22;
/** How deep the bowl is, for a distance from its middle. */
const bowl = (out: number): number => (out / RADIUS) ** 2 * 0.42;

/** The dish on its own, open towards +Y, with the back of its bowl at the origin. */
const dish = (detail: Detail): Part =>
  making((part) => {
    const sides = pick(detail, 48, 24, 12);
    const rows = pick(detail, 7, 4, 2);
    const curve = Array.from({ length: rows + 1 }, (_, index): Flat => {
      const out = (index / rows) * RADIUS;
      return [out, bowl(out)];
    });
    part.add('gloss', lathe(curve, sides), { colour: '#c4cad8' });
    part.add(
      'gloss',
      lathe(
        [...curve].reverse().map(([out, y]): Flat => [out, y + 0.03]),
        sides,
      ),
      { colour: WHITE },
    );
    part.add('gloss', new TorusGeometry(RADIUS, 0.035, pick(detail, 8, 5, 3), sides), {
      at: [0, bowl(RADIUS) + 0.015, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: ORANGE,
    });
    // The horn that listens, held over the middle of the bowl.
    const top = 1.02;
    around(3, (angle) => {
      bar(part, 'metal', polar(angle, 0.92, bowl(0.92) + 0.03), [0, top, 0], 0.02, STEEL, detail);
    });
    part.add(
      'gloss',
      lathe(
        [
          [0, top - 0.16],
          [0.11, top - 0.15],
          [0.07, top - 0.02],
          [0.1, top + 0.08],
          [0.05, top + 0.18],
          [0, top + 0.19],
        ],
        pick(detail, 18, 10, 6),
      ),
      { colour: ORANGE },
    );
    part.add('glow', new SphereGeometry(0.055, pick(detail, 12, 8, 5), pick(detail, 8, 5, 3)), {
      at: [0, top + 0.21, 0],
      colour: '#ff5a4d',
    });
    if (detail === 2) return;
    // Seams between the panels, and ribs that stiffen the back.
    around(12, (angle) => {
      const steps = pick(detail, 4, 2, 1);
      for (let index = 0; index < steps; index++) {
        const [near, far] = [index / steps, (index + 1) / steps].map(
          (share) => 0.16 + share * (RADIUS - 0.2),
        ) as Flat;
        bar(
          part,
          'metal',
          polar(angle, near, bowl(near) + 0.028),
          polar(angle, far, bowl(far) + 0.028),
          0.007,
          '#a7aec0',
          1,
        );
        bar(
          part,
          'metal',
          polar(angle, near, bowl(near) - 0.02),
          polar(angle, far, bowl(far) - 0.02),
          0.022,
          STEEL,
          1,
        );
      }
    });
    for (const out of [0.42, 0.82])
      part.add('metal', new TorusGeometry(out, 0.007, 4, sides), {
        at: [0, bowl(out) + 0.03, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: '#a7aec0',
      });
    part.add('metal', new CylinderGeometry(0.2, 0.3, 0.2, 20), { at: [0, -0.07, 0], colour: DARK });
  });

function station(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 28, 14, 8);
  part.add('gloss', rounded([1.5, 0.14, 1.5], 0.05, detail), {
    at: [0, 0.07, 0],
    colour: '#5b6278',
  });
  part.add(
    'gloss',
    lathe(
      [
        [0.55, 0.14],
        [0.5, 0.3],
        [0.3, 0.5],
        [0.26, 1.1],
        [0, 1.1],
      ],
      sides,
    ),
    {
      colour: WHITE,
    },
  );
  part.add('metal', new CylinderGeometry(0.34, 0.34, 0.14, sides), {
    at: [0, 1.16, 0],
    colour: DARK,
  });
  // A fork that turns, and the axle that lets the dish nod.
  const axle: Point = [0, 1.72, 0];
  for (const side of [-1, 1]) {
    bar(part, 'gloss', [side * 0.24, 1.2, 0], [side * 0.36, 1.74, 0], 0.07, WHITE, detail);
    part.add('metal', new CylinderGeometry(0.12, 0.12, 0.1, pick(detail, 16, 9, 6)), {
      at: [side * 0.37, axle[1], 0],
      turn: [0, 0, Math.PI / 2],
      colour: ORANGE,
    });
  }
  bar(part, 'metal', [-0.4, axle[1], 0], [0.4, axle[1], 0], 0.055, STEEL, detail);
  part.add('gloss', rounded([0.44, 0.36, 0.36], 0.06, detail), {
    at: [0, 1.78, 0.08],
    turn: [0.75, 0, 0],
    colour: '#5b6278',
  });
  part.join(dish(detail), { at: [0, 1.97, 0.24], turn: [0.75, 0, 0] });
  // The cabinet that writes down whatever it hears.
  part.add('gloss', rounded([0.46, 0.72, 0.34], 0.04, detail), {
    at: [0.5, 0.5, 0.5],
    turn: [0, 0.5, 0],
    colour: ORANGE,
  });
  if (detail === 2) return part;
  const front = (x: number, y: number, z: number): Point => [
    0.5 + Math.cos(0.5) * x + Math.sin(0.5) * z,
    y,
    0.5 - Math.sin(0.5) * x + Math.cos(0.5) * z,
  ];
  part.box('metal', [0.36, 0.24, 0.02], {
    at: front(0, 0.67, 0.172),
    turn: [0, 0.5, 0],
    colour: DARK,
  });
  part.box('glow', [0.31, 0.19, 0.02], {
    at: front(0, 0.67, 0.177),
    turn: [0, 0.5, 0],
    colour: '#0f3d4c',
  });
  // A wave on the screen, so somebody out there is talking.
  let last: Point | undefined;
  for (let step = 0; step <= 14; step++) {
    const share = step / 14;
    const next = front(
      -0.13 + share * 0.26,
      0.67 + Math.sin(share * 17) * 0.06 * Math.sin(share * Math.PI),
      0.19,
    );
    if (last) bar(part, 'glow', last, next, 0.006, '#6affc0', 1);
    last = next;
  }
  for (const [index, colour] of ['#5ee07c', '#ffc23c', '#46dcff'].entries())
    part.add('glow', new SphereGeometry(0.026, 9, 6), {
      at: front(-0.1 + index * 0.1, 0.45, 0.17),
      colour,
    });
  for (let slot = 0; slot < 3; slot++)
    part.box('metal', [0.28, 0.018, 0.02], {
      at: front(0, 0.32 - slot * 0.05, 0.17),
      turn: [0, 0.5, 0],
      colour: DARK,
    });
  bolts(
    part,
    [-0.64, 0.64].flatMap((x) => [-0.64, 0.64].map((z): Point => [x, 0.14, z])),
    0.045,
    detail,
  );
  const places: Point[] = [];
  around(8, (angle) => places.push(polar(angle, 0.44, 0.36)));
  bolts(part, places, 0.024, detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.4,
} satisfies ModelSource;
