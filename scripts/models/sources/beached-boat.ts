import { SphereGeometry } from 'three';
import { PAINT, bar, rounded, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { coil, pebbles, rope, sand, tufts } from '../kit/wild.ts';

type Point = [number, number, number];
/** The boat is built along X, with its bow towards +X. */
const [LONG, WIDE, DEEP] = [4.5, 0.82, 0.72];
const [TEAL, INNER, OAK] = ['#3f7f8c', '#8b6641', '#7a5230'];

/** Half the width of the hull, and the height of its edge and its keel, at a place along it. */
const beamAt = (s: number) =>
  WIDE *
  (s < 0.35
    ? 0.72 + 0.28 * Math.sin((s / 0.35) * (Math.PI / 2))
    : Math.cos(((s - 0.35) / 0.65) * (Math.PI / 2)) ** 0.72);
const edgeAt = (s: number) => DEEP + 0.34 * Math.max(0, s - 0.4) ** 2 * 2.2 + 0.1 * (1 - s) ** 4;
const keelAt = (s: number) => 0.62 * Math.max(0, s - 0.72) ** 2 * 7.2 + 0.08 * (1 - s) ** 6;

/** A point on the hull. `t` runs from the keel to the edge. */
const hullAt = (s: number, t: number, side: number, lift: number): Point => {
  const round = Math.sin((t * Math.PI) / 2) ** 0.8;
  const [low, high] = [keelAt(s), edgeAt(s)];
  return [(s - 0.5) * LONG, low + (high - low) * t ** 1.55, side * (beamAt(s) * round + lift)];
};

function hull(part: Part, detail: Detail): void {
  const planks = pick(detail, 6, 5, 4);
  const along = pick(detail, 26, 14, 7);
  for (const side of [-1, 1]) {
    for (let plank = 0; plank < planks; plank++) {
      const [low, high] = [plank / planks, (plank + 1) / planks];
      const isTop = plank === planks - 1;
      const colour = isTop ? PAINT.cream : TEAL;
      // Each plank overlaps the one under it, which is what makes the lines down the side.
      part.add(
        'gloss',
        sheet(
          along,
          1,
          (u, v) => hullAt(u, low + (high - low) * v, side, 0.035 - v * 0.03),
          side < 0,
        ),
        { colour, vary: 0.07 },
      );
      if (detail < 2) {
        part.add(
          'gloss',
          sheet(
            along,
            1,
            (u, v) => {
              const [x, y, z] = hullAt(u, low, side, 0.035 - 0.03 * (1 - v));
              return [x, y, z];
            },
            side < 0,
          ),
          { colour: '#28535c' },
        );
      }
    }
    part.add(
      'wood',
      sheet(along, pick(detail, 6, 4, 2), (u, v) => hullAt(u, v, side, -0.02), side > 0),
      { colour: INNER },
    );
    // The rail along the edge.
    part.add(
      'wood',
      sweep({
        path: Array.from({ length: 9 }, (_, index) => {
          const [x, y, z] = hullAt(Math.min(0.995, index / 8), 1, side, 0);
          return [x, y + 0.012, z] as Point;
        }),
        rows: pick(detail, 26, 14, 6),
        sides: pick(detail, 7, 5, 3),
        radius: () => 0.042,
      }),
      { colour: OAK },
    );
    if (detail === 2) continue;
    // Ribs inside, and iron pins for the oars.
    for (let rib = 0; rib < 7; rib++) {
      const s = 0.09 + rib * 0.125;
      part.add(
        'wood',
        sweep({
          path: [0, 0.25, 0.5, 0.75, 0.98].map((t) => hullAt(s, t, side, -0.04)),
          rows: pick(detail, 9, 5, 0),
          sides: 4,
          radius: () => 0.028,
        }),
        { colour: OAK },
      );
    }
    const [px, py, pz] = hullAt(0.52, 1, side, 0);
    for (const way of [-0.07, 0.07])
      bar(part, 'metal', [px + way, py, pz], [px + way, py + 0.13, pz], 0.013, PAINT.iron, 1);
  }
  // The flat board across the stern.
  part.add(
    'gloss',
    sheet(pick(detail, 10, 6, 4), 1, (u, v) => {
      const [x, y, z] = hullAt(0, Math.abs(u * 2 - 1), Math.sign(u - 0.5) || 1, 0.02);
      return [x - 0.01, y + (edgeAt(0) - y) * v, z];
    }),
    { colour: TEAL },
  );
  part.add(
    'wood',
    sheet(
      pick(detail, 10, 6, 4),
      1,
      (u, v) => {
        const [x, y, z] = hullAt(0, Math.abs(u * 2 - 1), Math.sign(u - 0.5) || 1, 0);
        return [x + 0.03, y + (edgeAt(0) - y) * v, z];
      },
      true,
    ),
    { colour: INNER },
  );
  part.add('wood', rounded([0.06, 0.07, beamAt(0) * 2 + 0.1], 0.02, detail), {
    at: [-LONG / 2, edgeAt(0) + 0.01, 0],
    colour: OAK,
  });
  // The stem at the bow, with an iron ring.
  part.add(
    'wood',
    sweep({
      path: [
        [LONG * 0.2, 0.01, 0],
        [LONG * 0.32, 0.12, 0],
        [LONG * 0.43, 0.42, 0],
        [LONG * 0.495, 0.86, 0],
        [LONG * 0.505, edgeAt(1) + 0.16, 0],
      ],
      rows: pick(detail, 16, 9, 4),
      sides: pick(detail, 8, 5, 4),
      radius: () => 0.055,
    }),
    { colour: OAK },
  );
  for (const s of [0.24, 0.5, 0.74]) {
    part.add('wood', rounded([0.28, 0.05, beamAt(s) * 1.86], 0.015, detail), {
      at: [(s - 0.5) * LONG, 0.5 + (s > 0.7 ? 0.12 : 0), 0],
      colour: '#a5794a',
    });
  }
}

function oar(detail: Detail): Part {
  const part = new Part();
  bar(part, 'wood', [-1.35, 0, 0], [0.95, 0, 0], 0.03, PAINT.pine, detail);
  part.add('wood', rounded([0.62, 0.025, 0.17], 0.012, detail), {
    at: [1.2, 0, 0],
    colour: PAINT.pine,
  });
  if (detail < 2)
    part.add('gloss', rounded([0.16, 0.03, 0.175], 0.012, detail), {
      at: [1.42, 0, 0],
      colour: PAINT.red,
    });
  return part;
}

function scene(detail: Detail): Part {
  const part = new Part();
  sand(part, [0, 0, 0], [2.6, 0.2, 1.3], detail);
  const boat = new Part();
  hull(boat, detail);
  boat.join(oar(detail), { at: [-0.3, 0.62, 0.18], turn: [0, 0.1, 0.03] });
  if (detail < 2) {
    coil(boat, [1.0, 0.36, 0.02], 0.2, 0.032, detail);
    // Water that has collected in the bottom, and a bucket that did not help.
    boat.box('glass', [1.1, 0.01, 0.62], { at: [-0.5, 0.2, 0], colour: '#7fb4c0' });
  }
  part.join(boat, { at: [0.1, 0.07, -0.12], turn: [0.24, 0.07, 0.045] });
  part.join(oar(detail), { at: [-0.35, 0.27, 1.02], turn: [0, -0.12, 0.03] });
  // A rope from the bow to a stake.
  bar(part, 'wood', [2.5, 0, 0.75], [2.62, 0.66, 0.78], 0.05, '#6b4a2e', detail);
  rope(
    part,
    [
      [2.36, 1.12, -0.2],
      [2.42, 0.6, 0.15],
      [2.5, 0.4, 0.5],
      [2.59, 0.5, 0.77],
    ],
    0.024,
    detail,
  );
  if (detail === 2) return part;
  // A crab has moved in underneath.
  part.add('gloss', new SphereGeometry(0.1, pick(detail, 14, 8, 0), pick(detail, 9, 5, 0)), {
    at: [1.5, 0.2, 0.92],
    size: [1.3, 0.6, 1],
    colour: '#d2502c',
  });
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.05, 9, 6), {
      at: [1.5 + side * 0.19, 0.2, 1.02],
      size: [0.8, 0.8, 1.2],
      colour: '#e0673c',
    });
    bar(
      part,
      'gloss',
      [1.5 + side * 0.04, 0.24, 0.98],
      [1.5 + side * 0.045, 0.31, 1.0],
      0.009,
      '#d2502c',
      2,
    );
    part.add('gloss', new SphereGeometry(0.016, 7, 5), {
      at: [1.5 + side * 0.045, 0.32, 1.0],
      colour: '#17120f',
    });
    for (let leg = 0; leg < 3; leg++) {
      bar(
        part,
        'gloss',
        [1.5 + side * 0.1, 0.2, 0.88 + leg * 0.045],
        [1.5 + side * 0.24, 0.13, 0.82 + leg * 0.07],
        0.011,
        '#d2502c',
        2,
      );
    }
  }
  tufts(
    part,
    [
      [-2.2, 0.03, 0.75],
      [-2.35, 0.02, -0.5],
      [2.1, 0.03, -0.85],
      [0.9, 0.05, -1.12],
    ],
    detail,
    { tall: 0.42 },
  );
  pebbles(
    part,
    [
      [-1.6, 1.05, 0.11],
      [-1.35, 1.14, 0.07],
      [1.9, 0.98, 0.09],
    ],
    ['#a99a80', '#8f8570'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: scene(detail) }),
  shading: 0.45,
} satisfies ModelSource;
