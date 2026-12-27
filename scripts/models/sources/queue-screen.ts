import {
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import { PAINT, bar, finial, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

type Flat = readonly [number, number];

const POST = -1.38;
const [MIDDLE, HEIGHT, TILT] = [-0.36, 3.12, 0.2];
/** Half the size of the picture. */
const [WIDE, TALL] = [0.68, 0.36];

const outline = (points: readonly Flat[]) => new Shape(points.map(([x, y]) => new Vector2(x, y)));

function roundedShape(halfWidth: number, halfHeight: number, corner: number, detail: Detail) {
  const steps = pick(detail, 6, 3, 1);
  const points: Flat[] = [];
  for (let quarter = 0; quarter < 4; quarter++) {
    const [sx, sy] = [quarter === 0 || quarter === 3 ? 1 : -1, quarter < 2 ? 1 : -1];
    for (let step = 0; step <= steps; step++) {
      const angle = ((quarter + step / steps) * Math.PI) / 2;
      points.push([
        sx * (halfWidth - corner) + Math.cos(angle) * corner,
        sy * (halfHeight - corner) + Math.sin(angle) * corner,
      ]);
    }
  }
  return outline(points);
}

const slab = (shape: Shape, depth: number, detail: Detail, bevel = 0.018) =>
  new ExtrudeGeometry(
    shape,
    detail === 2
      ? { depth, bevelEnabled: false }
      : {
          depth: depth - bevel * 2,
          bevelEnabled: true,
          bevelThickness: bevel,
          bevelSize: bevel,
          bevelOffset: -bevel,
          bevelSegments: pick(detail, 2, 1, 0),
        },
  ).translate(0, 0, detail === 2 ? 0 : bevel);

const star = (outer: number, inner: number, points: number): Flat[] =>
  Array.from({ length: points * 2 }, (_, index) => {
    const angle = (index / (points * 2)) * Math.PI * 2;
    const out = index % 2 ? inner : outer;
    return [Math.sin(angle) * out, Math.cos(angle) * out];
  });

/** A fairground at sunset, made of flat shapes in layers. Each layer is a clear step forward. */
function picture(part: Part, detail: Detail): void {
  const flat = (points: readonly Flat[], layer: number, colour: string, at: Flat = [0, 0]) =>
    part.add('gloss', new ShapeGeometry(outline(points)), {
      at: [at[0], at[1], 0.112 + layer * 0.011],
      colour,
    });
  const bands = ['#2b2f6e', '#5a3d8a', '#a84a86', '#e8705f', '#f7a94e'];
  bands.forEach((colour, index) => {
    const [top, low] = [TALL - index * 0.13, TALL - (index + 1) * 0.13];
    flat(
      [
        [-WIDE, low],
        [WIDE, low],
        [WIDE, top],
        [-WIDE, top],
      ],
      0,
      colour,
    );
  });
  const steps = pick(detail, 20, 10, 5);
  const hill = (height: (x: number) => number): Flat[] => [
    [-WIDE, -TALL],
    [WIDE, -TALL],
    ...Array.from({ length: steps + 1 }, (_, index): Flat => {
      const x = WIDE - (index / steps) * WIDE * 2;
      return [x, height(x)];
    }),
  ];
  part.add('bulb', new CircleGeometry(0.15, pick(detail, 28, 14, 7)), {
    at: [0.2, -0.08, 0.123],
    colour: '#ffd873',
  });
  flat(
    hill((x) => -0.14 + Math.sin(x * 5 + 1) * 0.05),
    2,
    '#6d3f86',
  );
  flat(
    hill((x) => -0.23 + Math.sin(x * 4 - 1.6) * 0.045),
    5,
    '#1f6f6b',
  );
  if (detail === 2) return;

  // A big wheel on the left.
  const wheel: Flat = [-0.36, 0.02];
  for (const lean of [-1, 1]) {
    flat(
      [
        [-0.012, 0],
        [lean * 0.11 - 0.012, -0.26],
        [lean * 0.11 + 0.012, -0.26],
        [0.012, 0],
      ],
      3,
      '#f6e8c8',
      wheel,
    );
  }
  part.add('gloss', new TorusGeometry(0.2, 0.011, 4, pick(detail, 32, 16, 0)), {
    at: [wheel[0], wheel[1], 0.15],
    colour: '#fbf6ea',
  });
  for (let index = 0; index < 4; index++) {
    part.box('gloss', [0.4, 0.01, 0.008], {
      at: [wheel[0], wheel[1], 0.15],
      turn: [0, 0, (index * Math.PI) / 4],
      colour: '#fbf6ea',
    });
  }
  const cabins = [PAINT.red, PAINT.yellow, '#3fb8af', PAINT.pink];
  for (let index = 0; index < 8; index++) {
    const angle = (index * Math.PI) / 4;
    part.add('gloss', new SphereGeometry(0.032, pick(detail, 10, 6, 0), pick(detail, 6, 4, 0)), {
      at: [wheel[0] + Math.sin(angle) * 0.2, wheel[1] + Math.cos(angle) * 0.2, 0.156],
      size: [1, 1, 0.4],
      colour: cabins[index % 4] as string,
    });
  }

  // A striped tent on the right.
  const tent: Flat = [0.4, -0.27];
  for (let index = 0; index < 6; index++) {
    const [left, right] = [index / 6 - 0.5, (index + 1) / 6 - 0.5];
    flat(
      [
        [left * 0.34, 0],
        [right * 0.34, 0],
        [right * 0.34, 0.13],
        [left * 0.34, 0.13],
      ],
      6,
      index % 2 ? PAINT.white : PAINT.red,
      tent,
    );
    flat(
      [
        [left * 0.42, 0.12],
        [right * 0.42, 0.12],
        [right * 0.02, 0.31],
        [left * 0.02, 0.31],
      ],
      7,
      index % 2 ? PAINT.yellow : PAINT.blue,
      tent,
    );
  }
  flat(
    [
      [0, 0.3],
      [0.07, 0.335],
      [0, 0.37],
    ],
    7,
    PAINT.red,
    tent,
  );
  for (const [x, y, size] of [
    [0.05, 0.27, 0.03],
    [-0.05, 0.17, 0.02],
    [0.24, 0.22, 0.022],
    [0.56, 0.28, 0.026],
    [-0.62, 0.3, 0.024],
  ] as const) {
    flat(star(size, size * 0.42, 4), 1, '#fff3cf', [x, y]);
  }
}

/** The screen, facing +Z, with its middle at the origin. */
function board(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', slab(roundedShape(0.88, 0.54, 0.17, detail), 0.24, detail, 0.03), {
    at: [0, 0, -0.14],
    colour: PAINT.red,
  });
  part.add('gloss', slab(roundedShape(0.83, 0.49, 0.14, detail), 0.02, detail, 0.004), {
    at: [0, 0, 0.088],
    colour: PAINT.navy,
  });
  picture(part, detail);

  // Light bulbs all the way round the picture.
  const [lineX, lineY] = [0.762, 0.428];
  if (detail === 2) {
    for (const side of [-1, 1]) {
      part.box(
        'bulb',
        [lineX * 1.86, 0.05, 0.03],
        { at: [0, side * lineY, 0.12], colour: PAINT.bulb },
        3,
      );
      part.box(
        'bulb',
        [0.05, lineY * 1.72, 0.03],
        { at: [side * lineX, 0, 0.12], colour: PAINT.bulb },
        3,
      );
    }
  } else {
    // A cream lip keeps the bulbs apart from the picture.
    for (const side of [-1, 1]) {
      part.box('gloss', [WIDE * 2 + 0.05, 0.025, 0.09], {
        at: [0, side * (TALL + 0.0125), 0.145],
        colour: PAINT.cream,
      });
      part.box('gloss', [0.025, TALL * 2, 0.09], {
        at: [side * (WIDE + 0.0125), 0, 0.145],
        colour: PAINT.cream,
      });
    }
    const [across, up] = [pick(detail, 13, 9, 0), pick(detail, 7, 5, 0)];
    const places: Flat[] = [];
    for (let index = 0; index < across; index++) {
      const x = -lineX + (index / (across - 1)) * lineX * 2;
      places.push([x, lineY], [x, -lineY]);
    }
    for (let index = 1; index < up - 1; index++) {
      const y = -lineY + (index / (up - 1)) * lineY * 2;
      places.push([lineX, y], [-lineX, y]);
    }
    for (const [x, y] of places) {
      // Corners sit further in, because the board is rounded.
      const pull = Math.abs(x) === lineX && Math.abs(y) === lineY ? 0.965 : 1;
      part.add('bulb', new SphereGeometry(0.029, pick(detail, 9, 5, 0), pick(detail, 6, 3, 0)), {
        at: [x * pull, y * pull, 0.122],
        colour: PAINT.bulb,
      });
    }
  }

  // The crest: a starburst on a stepped, rounded top.
  part.add('gloss', slab(roundedShape(0.4, 0.13, 0.12, detail), 0.16, detail, 0.02), {
    at: [0, 0.57, -0.1],
    colour: PAINT.teal,
  });
  part.add('gold', slab(outline(star(0.25, 0.11, 8)), 0.05, detail, 0.008), {
    at: [0, 0.63, 0.062],
    colour: PAINT.gold,
  });
  part.add('bulb', new SphereGeometry(0.08, pick(detail, 16, 8, 5), pick(detail, 10, 5, 3)), {
    at: [0, 0.63, 0.1],
    size: [1, 1, 0.6],
    colour: PAINT.bulb,
  });
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    for (const [out, size] of [
      [0.29, 0.032],
      [0.36, 0.022],
    ] as const) {
      part.add('bulb', new SphereGeometry(size, pick(detail, 9, 5, 0), pick(detail, 6, 3, 0)), {
        at: [side * out, 0.6, 0.065],
        colour: PAINT.bulb,
      });
    }
    // Chrome trim down the sides.
    for (const y of [-0.12, 0, 0.12]) {
      part.box('metal', [0.03, 0.045, 0.2], { at: [side * 0.885, y, -0.03], colour: '#c9d0d6' });
    }
  }
  // The back has a plain cream panel with a star, for people looking from behind.
  part.add('gloss', slab(roundedShape(0.72, 0.38, 0.12, detail), 0.03, detail, 0.008), {
    at: [0, 0, -0.16],
    colour: PAINT.cream,
  });
  for (const [size, z, colour] of [
    [0.27, -0.172, PAINT.gold],
    [0.17, -0.184, PAINT.teal],
  ] as const) {
    part.add('gloss', slab(outline(star(size, size * 0.42, 5)), 0.024, detail, 0.004), {
      at: [0, -0.02, z],
      colour,
    });
  }
  return part;
}

function screen(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 18, 9, 5);
  part.add('gloss', new CylinderGeometry(0.045, 0.052, 3.5, sides, pick(detail, 6, 3, 1)), {
    at: [POST, 1.75, 0],
    colour: PAINT.teal,
  });
  part.join(board(detail), { at: [MIDDLE, HEIGHT, 0.06], turn: [TILT, 0, 0] });
  // Two arms hold the screen from behind.
  for (const y of detail === 2 ? [HEIGHT] : [HEIGHT - 0.24, HEIGHT + 0.24]) {
    const inside = 0.04 + (y - HEIGHT) * TILT;
    bar(part, 'metal', [POST, y, 0], [MIDDLE - 0.82, y, inside], 0.03, PAINT.steel, detail);
  }
  if (detail === 2) return part;
  part.add(
    'gold',
    lathe(
      [
        [0.069, 0],
        [0.069, 0.05],
        [0.056, 0.08],
        [0.05, 0.12],
      ],
      sides,
    ),
    { at: [POST, 0, 0], colour: PAINT.gold },
  );
  for (const y of [1.1, 1.18, 2.5]) {
    part.add('gold', new CylinderGeometry(0.058, 0.058, 0.035, sides), {
      at: [POST, y, 0],
      colour: PAINT.gold,
    });
  }
  finial(part, [POST, 3.49, 0], 0.12, detail);
  // A brace under the screen, tucked against the post side.
  bar(
    part,
    'metal',
    [POST, 2.42, 0],
    [MIDDLE - 0.6, HEIGHT - 0.5, 0.02],
    0.02,
    PAINT.steel,
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: screen(detail) }),
  shading: 0.35,
} satisfies ModelSource;
