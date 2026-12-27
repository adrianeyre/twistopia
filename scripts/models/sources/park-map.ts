import { CylinderGeometry, ShapeGeometry, SphereGeometry } from 'three';
import type { Shape } from 'three';
import { circle, cutout, hoop, polygon, smooth, soft, tiles } from '../kit/buildings.ts';
import { PAINT, bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A map of the park on a stand, with a shingled roof and a lamp that shines down on it. */
const Z = 0.8;
const TIMBER = '#7a4d2b';
/** The middle of the map, and the front of its paper. */
const [MIDDLE, PAPER] = [1.3, Z + 0.05];
const [WIDE, TALL] = [1.46, 0.98];
type Flat = readonly [number, number];

/** The map, from the ground up. Each layer is a little in front of the one before. */
function map(part: Part, detail: Detail): void {
  const layer = pick(detail, 0.004, 0.005, 0.012);
  const draw = (depth: number, colour: string, ...shapes: Shape[]) => {
    for (const shape of shapes) {
      // Close up, each layer is a piece of card. Further away, only its face shows.
      const card =
        detail === 0
          ? cutout(shape, layer * depth, detail)
          : new ShapeGeometry(shape, 5).translate(0, 0, layer * depth);
      part.add('matte', card, { at: [0, MIDDLE, PAPER], colour });
    }
  };
  part.add('matte', soft([WIDE, TALL, 0.03], 0.006, detail), {
    at: [0, MIDDLE, PAPER - 0.0149],
    colour: '#f4e3b8',
  });
  draw(
    1,
    '#8cc06a',
    smooth([
      [-0.64, -0.3],
      [-0.3, -0.42],
      [0.1, -0.4],
      [0.46, -0.4],
      [0.62, -0.18],
      [0.6, 0.2],
      [0.44, 0.38],
      [0.06, 0.41],
      [-0.4, 0.4],
      [-0.64, 0.18],
    ]),
  );
  draw(
    2,
    '#57aed1',
    smooth([
      [0.12, -0.02],
      [0.3, -0.1],
      [0.48, -0.02],
      [0.46, 0.14],
      [0.3, 0.16],
      [0.18, 0.1],
    ]),
  );
  if (detail === 2) {
    draw(2, '#d8483a', circle(-0.36, 0.18, 0.13));
    draw(2, '#f2b632', circle(-0.05, -0.2, 0.1));
    return;
  }
  // Paths, in the colour of sand.
  const path = (points: readonly Flat[], width: number, colour: string, depth: number) => {
    const line = tube(
      points.map(([x, y]) => [x, y, 0] as const),
      width,
      1,
    );
    part.add('matte', line, {
      at: [0, MIDDLE, PAPER + depth * layer],
      size: [1, 1, 0.12],
      colour,
    });
  };
  const sand = '#f3dba0';
  path(
    [
      [0, -0.42],
      [-0.02, -0.3],
      [-0.14, -0.12],
      [-0.1, 0.06],
      [0.04, 0.2],
      [0.26, 0.26],
      [0.46, 0.22],
    ],
    0.026,
    sand,
    1,
  );
  path(
    [
      [-0.14, -0.12],
      [-0.32, -0.08],
      [-0.5, -0.14],
    ],
    0.022,
    sand,
    1,
  );
  path(
    [
      [-0.02, -0.28],
      [0.2, -0.24],
      [0.44, -0.25],
    ],
    0.022,
    sand,
    1,
  );
  // An island with a boat beside it.
  draw(3, '#8cc06a', circle(0.35, 0.05, 0.04));
  draw(
    3,
    PAINT.darkOak,
    polygon([
      [0.19, 0.03],
      [0.205, 0.005],
      [0.255, 0.005],
      [0.27, 0.03],
    ]),
  );
  draw(
    3,
    PAINT.white,
    polygon([
      [0.225, 0.036],
      [0.27, 0.036],
      [0.225, 0.095],
    ]),
  );
  // A Coaster on its trestles.
  const track: Flat[] = [
    [-0.57, 0.08],
    [-0.5, 0.15],
    [-0.42, 0.31],
    [-0.35, 0.3],
    [-0.3, 0.14],
    [-0.24, 0.14],
    [-0.19, 0.24],
    [-0.14, 0.24],
    [-0.1, 0.14],
  ];
  track.slice(1, 8).forEach(([x, y]) => {
    draw(
      2,
      PAINT.oak,
      polygon([
        [x - 0.006, 0.07],
        [x + 0.006, 0.07],
        [x + 0.006, y],
        [x - 0.006, y],
      ]),
    );
  });
  path(track, 0.012, '#d8332a', 3);
  // A big wheel.
  const [wx, wy] = [0.5, -0.03 + 0.34] as const;
  draw(3, '#8e4fb0', hoop(wx - 0.02, wy - 0.02, 0.095, 0.078));
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * Math.PI * 2;
    const [dx, dy] = [Math.sin(angle), Math.cos(angle)];
    draw(
      4,
      index % 2 ? PAINT.yellow : '#d8483a',
      circle(wx - 0.02 + dx * 0.087, wy - 0.02 + dy * 0.087, 0.016),
    );
    if (index < 4) {
      const [px, py] = [dy * 0.003, -dx * 0.003];
      const [ox, oy] = [wx - 0.02, wy - 0.02];
      draw(
        3,
        '#8e4fb0',
        polygon(
          [
            [ox - dx * 0.08 - px, oy - dy * 0.08 - py],
            [ox + dx * 0.08 - px, oy + dy * 0.08 - py],
            [ox + dx * 0.08 + px, oy + dy * 0.08 + py],
            [ox - dx * 0.08 + px, oy - dy * 0.08 + py],
          ]
            .map(([x, y]) => [x as number, y as number] as const)
            .reverse(),
        ),
      );
    }
  }
  // Striped tents.
  const tent = (x: number, y: number, size: number, colour: string) => {
    draw(
      2,
      PAINT.white,
      polygon([
        [x - size, y],
        [x + size, y],
        [x + size * 0.86, y + size * 0.8],
        [x - size * 0.86, y + size * 0.8],
      ]),
    );
    for (const shift of [-0.62, 0, 0.62]) {
      draw(
        3,
        colour,
        polygon([
          [x + (shift - 0.17) * size, y],
          [x + (shift + 0.17) * size, y],
          [x + (shift + 0.15) * size, y + size * 0.8],
          [x + (shift - 0.15) * size, y + size * 0.8],
        ]),
      );
    }
    draw(
      4,
      colour,
      polygon([
        [x - size * 1.12, y + size * 0.76],
        [x + size * 1.12, y + size * 0.76],
        [x, y + size * 1.6],
      ]),
    );
  };
  tent(-0.42, -0.32, 0.075, '#d8483a');
  tent(0.24, -0.38, 0.062, '#2f7fb8');
  tent(-0.27, -0.27, 0.05, '#e99a2e');
  // Trees.
  for (const [x, y] of [
    ...([
      [-0.56, -0.24],
      [-0.55, -0.02],
      [-0.3, 0.01],
      [0.08, 0.32],
      [-0.03, 0.34],
      [0.55, -0.12],
    ] as const),
    ...([
      [0.5, -0.33],
      [0.4, -0.35],
      [0.05, -0.13],
      [0.14, -0.15],
    ] as const),
  ]) {
    draw(
      2,
      TIMBER,
      polygon([
        [x - 0.006, y - 0.045],
        [x + 0.006, y - 0.045],
        [x + 0.006, y],
        [x - 0.006, y],
      ]),
    );
    draw(3, '#3f8a45', circle(x, y, 0.03));
  }
  // "You are here", at the gate, and a compass.
  draw(5, '#d8202a', circle(0, -0.27, 0.034));
  draw(
    5,
    '#d8202a',
    polygon([
      [-0.028, -0.288],
      [0, -0.345],
      [0.028, -0.288],
    ]),
  );
  draw(6, PAINT.white, circle(0, -0.27, 0.014));
  draw(1, PAINT.navy, hoop(-0.655, 0.4, 0.05, 0.042));
  draw(
    2,
    '#d8483a',
    polygon([
      [-0.67, 0.4],
      [-0.64, 0.4],
      [-0.655, 0.46],
    ]),
  );
  draw(
    2,
    PAINT.navy,
    polygon([
      [-0.64, 0.4],
      [-0.67, 0.4],
      [-0.655, 0.34],
    ]),
  );
}

function stand(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const x = side * 0.84;
    part.add('wood', soft([0.12, 2.0, 0.12], 0.018, detail), {
      at: [x, 1.0, Z],
      colour: TIMBER,
      vary: 0.05,
    });
    if (detail === 2) continue;
    part.add(
      'matte',
      lathe(
        [
          [0.15, 0],
          [0.15, 0.08],
          [0.11, 0.14],
          [0, 0.15],
        ],
        pick(detail, 16, 8, 0),
      ),
      { at: [x, 0, Z], colour: PAINT.concrete },
    );
    // Braces under the roof.
    part.add('wood', soft([0.06, 0.4, 0.06], 0.01, detail), {
      at: [x, 1.88, Z + 0.14],
      turn: [0.75, 0, 0],
      colour: TIMBER,
    });
    part.add('wood', soft([0.06, 0.4, 0.06], 0.01, detail), {
      at: [x, 1.88, Z - 0.14],
      turn: [-0.75, 0, 0],
      colour: TIMBER,
    });
  }
  // The board and its frame.
  part.add('wood', soft([1.56, 1.08, 0.06], 0.01, detail), {
    at: [0, MIDDLE, Z],
    colour: '#8f5d35',
  });
  for (const side of detail === 2 ? [] : [-1, 1]) {
    part.add('gloss', rounded([1.62, 0.07, 0.12], 0.02, 1), {
      at: [0, MIDDLE + side * 0.52, Z + 0.012],
      colour: PAINT.green,
    });
    part.add('gloss', rounded([0.07, 1.11, 0.12], 0.02, 1), {
      at: [side * 0.755, MIDDLE, Z + 0.012],
      colour: PAINT.green,
    });
  }
  map(part, detail);

  // The roof.
  const [low, high, out, half] = [2.0, 2.34, 0.42, 1.06];
  const lean = Math.atan((high - low) / out);
  for (const side of [-1, 1]) {
    part.box('wood', [half * 2, 0.04, Math.hypot(out, high - low)], {
      at: [0, (low + high) / 2 - 0.02, Z + (side * out) / 2],
      turn: [side * lean, 0, 0],
      colour: TIMBER,
    });
    const at = (x: number, y: number, z: number) => [side * x, y + 0.006, Z + side * z] as const;
    tiles(
      part,
      {
        eave: [at(-half - 0.02, low - 0.016, out + 0.02), at(half + 0.02, low - 0.016, out + 0.02)],
        ridge: [at(-half - 0.02, high, 0), at(half + 0.02, high, 0)],
        rows: 5,
        tile: 0.15,
        material: 'wood',
        colour: '#a5683a',
        round: false,
      },
      detail,
    );
  }
  if (detail < 2) {
    bar(
      part,
      'wood',
      [-half - 0.04, high + 0.015, Z],
      [half + 0.04, high + 0.015, Z],
      0.032,
      TIMBER,
      detail,
    );
    const gable = polygon([
      [-out + 0.05, 0],
      [out - 0.05, 0],
      [0, high - low - 0.05],
    ]);
    for (const x of [-0.92, 0.9]) {
      part.add('wood', cutout(gable, 0.02, detail), {
        at: [x, low - 0.01, Z],
        turn: [0, Math.PI / 2, 0],
        colour: '#8f5d35',
      });
    }
    part.box('wood', [1.7, 0.08, 0.08], { at: [0, 1.98, Z], colour: TIMBER });
    // The lamp: a brass shade on an arm, leaning out over the map.
    part.add(
      'gold',
      tube(
        [
          [0, 1.98, Z + 0.03],
          [0, 2.02, Z + 0.17],
          [0, 1.99, Z + 0.27],
          [0, 1.95, Z + 0.28],
        ],
        0.012,
        detail,
      ),
      { colour: PAINT.brass },
    );
    part.add(
      'gold',
      lathe(
        [
          [0.108, -0.055],
          [0.1, -0.02],
          [0.05, 0.03],
          [0.02, 0.05],
          [0, 0.05],
        ],
        pick(detail, 20, 10, 0),
      ),
      { at: [0, 1.93, Z + 0.28], colour: PAINT.brass },
    );
    part.add('bulb', new CylinderGeometry(0.1, 0.1, 0.012, pick(detail, 20, 10, 0)), {
      at: [0, 1.878, Z + 0.28],
      colour: PAINT.bulb,
    });
  }
  part.add('bulb', new SphereGeometry(0.058, pick(detail, 14, 8, 5), pick(detail, 10, 5, 3)), {
    at: [0, 1.87, Z + 0.28],
    colour: PAINT.bulb,
  });
  return part;
}

export default {
  build: (detail) => ({ static: stand(detail) }),
  shading: 0.4,
} satisfies ModelSource;
