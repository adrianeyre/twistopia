import { cutout, polygon } from '../kit/buildings.ts';
import { block } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { drum, wire } from '../kit/coasters.ts';
import { bar, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/**
 * A heart of light as tall as a house. The train goes through the middle of it, between two walls
 * of loudspeakers. The rails are 1.6 m up.
 */
const [BLACK, PLUM, PINK, CYAN, CHROME] = ['#1d1829', '#3b3152', '#ff2e88', '#45e6ff', '#b9bdd0'];
/** The heart stops at the top of the speakers, so that its point never crosses the track. */
const FLOOR = 4.5;

/** Half of a heart, from the dip at the top round to the speakers, on one side. */
function half(size: number, side: number, z: number, count: number): Point[] {
  const all = Array.from({ length: 80 }, (_, index): Point => {
    const t = (index / 79) * Math.PI;
    const up = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [side * Math.sin(t) ** 3 * 16 * size, 6.75 + up * size * 0.98, z];
  }).filter(([, y]) => y > FLOOR + 0.1);
  return Array.from(
    { length: count },
    (_, index) => all[Math.round((index / (count - 1)) * (all.length - 1))] as Point,
  );
}

function speakers(part: Part, side: number, detail: Detail): void {
  const x = side * 3.4;
  part.add('gloss', rounded([2.3, FLOOR, 5.4], 0.12, detail), {
    at: [x, FLOOR / 2, 0],
    colour: BLACK,
  });
  part.add('gloss', rounded([3.2, 0.16, 5.6], 0.05, detail), {
    at: [x - side * 0.38, FLOOR + 0.1, 0],
    colour: PLUM,
  });
  for (const facing of [-1, 1]) {
    const z = facing * 2.7;
    for (const [dx, y, radius] of [
      [0, 1.05, 0.86],
      [0, 2.75, 0.66],
      [-0.55, 3.9, 0.34],
      [0.55, 3.9, 0.34],
    ] as const) {
      drum(part, 'metal', [x + dx, y, z], radius, 0.12, CHROME, detail);
      drum(part, 'gloss', [x + dx, y, z + facing * 0.03], radius * 0.88, 0.12, PLUM, detail);
      drum(part, 'glow', [x + dx, y, z + facing * 0.07], radius * 0.36, 0.1, PINK, detail);
      if (detail === 2) continue;
      const ring = Array.from({ length: 25 }, (_, index): Point => {
        const angle = (index / 24) * Math.PI * 2;
        return [
          x + dx + Math.cos(angle) * radius * 0.66,
          y + Math.sin(angle) * radius * 0.66,
          z + facing * 0.1,
        ];
      });
      part.add('glow', wire(ring, 0.03, detail), { colour: CYAN });
    }
  }
  // Rows of lights on both long sides rise and fall like a tune.
  const columns = pick(detail, 15, 8, 4);
  for (const out of [-1, 1]) {
    for (let column = 0; column < columns; column++) {
      const share = (column + 0.5) / columns;
      const level = 0.9 + 2.9 * Math.abs(Math.sin(share * 8.5 + side) * Math.cos(share * 3));
      const steps = Math.max(1, Math.round(level / 0.26));
      for (let step = 0; step < (detail === 0 ? steps : 1); step++) {
        const high = detail === 0 ? 0.2 : level;
        part.box('glow', [0.05, high, (5 / columns) * 0.66], {
          at: [
            x + out * 1.16,
            0.28 + (detail === 0 ? step * 0.26 + 0.1 : level / 2),
            (share - 0.5) * 5,
          ],
          colour: step > 9 ? PINK : step > 5 ? '#a44bff' : CYAN,
        });
      }
    }
  }
}

function build(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [10.4, 0.12, 6.6], { at: [0, 0.02, 0], colour: '#57516a' }, 1.6);
  for (const side of [-1, 1]) {
    speakers(part, side, detail);
    // Seven hearts, one inside the next, that swell towards the middle and fall away again.
    const layers = pick(detail, 7, 5, 3);
    for (let layer = 0; layer < layers; layer++) {
      const share = layer / (layers - 1);
      const swell = Math.sin(share * Math.PI);
      const z = (share - 0.5) * 4.6;
      const isBright = layer % 2 === 0;
      part.add(
        isBright ? 'glow' : 'gloss',
        wire(
          half(0.262 + swell * 0.035, side, z, pick(detail, 34, 18, 9)),
          isBright ? 0.13 : 0.2,
          detail,
        ),
        { colour: isBright ? (swell > 0.9 ? '#ff6aad' : PINK) : BLACK },
      );
    }
    if (detail === 2) continue;
    for (const share of [0.25, 0.5, 0.72]) {
      const [front, back] = [-2.3, 2.3].map(
        (z) => half(0.275, side, z, 21)[Math.round(share * 20)] as Point,
      ) as [Point, Point];
      bar(part, 'metal', front, back, 0.06, CHROME, detail);
    }
  }
  // The beat crosses the front and the back, high over the train.
  const beat: readonly Flat[] = [
    [-4.4, 7.4],
    [-2.7, 7.4],
    [-2.2, 8.05],
    [-1.7, 7.4],
    [-1.1, 7.4],
    [-0.75, 6.75],
    [0, 10.1],
    [0.7, 6.0],
    [1.15, 7.4],
    [1.9, 7.4],
    [2.4, 8.2],
    [2.95, 7.4],
    [4.4, 7.4],
  ];
  for (const z of [-2.55, 2.55]) {
    beat.slice(1).forEach(([x, y], index) => {
      const [x0, y0] = beat[index] as Flat;
      bar(part, 'glow', [x0, y0, z], [x, y, z], 0.09, '#ffffff', detail);
      if (detail === 0) {
        part.add(
          'glow',
          cutout(
            polygon([
              [-0.09, 0],
              [0, 0.09],
              [0.09, 0],
              [0, -0.09],
            ]),
            0.1,
            1,
          ),
          {
            at: [x, y, z - 0.05],
            colour: '#ffffff',
          },
        );
      }
    });
  }
  if (detail < 2) {
    // Low lamps mark the way in on both sides of the track.
    for (const side of [-1, 1]) {
      for (const z of [-3.1, 3.1]) {
        block(part, 'gloss', [0.3, 0.7, 0.3], [side * 2.2, 0.4, z], BLACK, detail);
        block(part, 'glow', [0.32, 0.12, 0.32], [side * 2.2, 0.66, z], CYAN, detail);
      }
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
