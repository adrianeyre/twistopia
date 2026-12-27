import { Brush, HALF, TAU, circle, outline, upTo } from './brush.ts';
import type { Point } from './brush.ts';
import { PAINT, sheet } from './fairground.ts';
import { BROW, eyes } from './keepsakes.ts';
import { Part, pick, random } from './part.ts';
import type { Detail } from './part.ts';
import { sweep } from './plants.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from './sculpt.ts';

/**
 * What the newer Stalls sell, at the size that a hand holds, with the hand at the origin. The
 * Stalls use the same shapes, much larger, as their signs.
 */

/** Everything is small, so nothing may be left out for its size alone. */
const small = (detail: Detail) => new Brush(detail, new Part(), pick(detail, 0, 0.008, 0.03));

/** A slice of pizza that points up, with its toppings on the side that faces +Z. */
export function pizzaSlice(detail: Detail): Part {
  const b = small(detail);
  const [low, high] = [-0.045, 0.15];
  const half = (y: number) => 0.082 * (1 - (y - low) / (high - low)) + 0.004;
  const wedge = (grow: number) =>
    outline([
      [-half(low) * grow, low],
      [half(low) * grow, low],
      [half(high) * grow, high * (grow < 1 ? 0.96 : 1)],
      [-half(high) * grow, high * (grow < 1 ? 0.96 : 1)],
    ]);
  b.part.add('matte', b.gemCan(0.017, 0.017, 0.18, pick(detail, 14, 8, 5)), {
    at: [0, low - 0.004, 0],
    turn: [0, 0, HALF],
    colour: '#c98a3f',
  });
  for (const side of [-1, 1]) b.ball('matte', [side * 0.09, low - 0.004, 0], 0.017, '#b8752f');
  b.cut('matte', wedge(1), 0.012, [0, 0, -0.008], '#e0ae62');
  b.cut('matte', wedge(0.94), 0.005, [0, 0.003, 0.003], '#c23a22');
  b.cut('gloss', wedge(0.88), 0.006, [0, 0.006, 0.005], '#ffd05a');
  // Cheese that has run over the edge.
  for (const [x, y, long] of [
    [-0.052, 0.01, 0.026],
    [0.043, 0.035, 0.02],
    [0.02, 0.095, 0.022],
  ] as const)
    b.ball('gloss', [x, y, 0.009], [0.011, long, 0.006], '#ffd05a');
  for (const [x, y] of [
    [-0.034, -0.006],
    [0.034, 0.002],
    [0.0, 0.045],
    [-0.006, 0.098],
  ] as const) {
    b.can(
      'gloss',
      [x, y, 0.0125],
      [0.0165, 0.0165, 0.006],
      '#b8332a',
      [HALF, 0, 0],
      pick(detail, 16, 9, 6),
    );
    if (detail === 0) b.hoop('gloss', [x, y, 0.0155], [0.0155, 0.0018], '#8f231d');
  }
  for (const [x, y, turn] of [
    [0.006, 0.012, 0.5],
    [-0.022, 0.062, 2],
    [0.017, 0.074, 1],
  ] as const)
    b.ball('leaf', [x, y, 0.013], [0.012, 0.006, 0.003], '#4a9a3c', [0, 0, turn]);
  if (detail === 0)
    for (const [x, y] of [
      [-0.052, 0.018],
      [0.05, -0.016],
      [0.02, 0.028],
      [-0.013, 0.026],
    ] as const)
      b.hoop('gloss', [x, y, 0.0135], [0.0065, 0.0024], '#2c2a2e');
  return b.part;
}

/** One piece of popcorn: a burst of soft lumps round a darker middle. */
export function kernel(b: Brush, at: Point, size: number, tone: string): void {
  if (b.detail > 0) {
    b.bead('matte', at, size, tone);
    return;
  }
  for (const lump of upTo(3)) {
    const angle = lump * 2.1 + at[0] * 90;
    b.bead(
      'matte',
      [
        at[0] + Math.sin(angle) * size * 0.55,
        at[1] + ((lump % 2) - 0.3) * size * 0.6,
        at[2] + Math.cos(angle) * size * 0.55,
      ],
      size * 0.68,
      lump === 2 ? '#f2c75c' : tone,
    );
  }
}

/** A square striped box, wider at the top, with pointed edges. Its foot is at y = 0. */
export function stripedBox(
  b: Brush,
  { foot, mouth, high, stripes }: { foot: number; mouth: number; high: number; stripes: number },
  colours: readonly [string, string],
): void {
  const thick = mouth * 0.035;
  for (const side of upTo(4)) {
    const angle = side * HALF;
    const place = (along: number, y: number, inset: number): Point => {
      const half = foot + (mouth - foot) * (y / high) - inset;
      const [x, z] = [along * half, half];
      return [
        x * Math.cos(angle) + z * Math.sin(angle),
        y,
        z * Math.cos(angle) - x * Math.sin(angle),
      ];
    };
    for (const stripe of upTo(stripes)) {
      const [from, to] = [(stripe / stripes) * 2 - 1, ((stripe + 1) / stripes) * 2 - 1];
      const colour = colours[stripe % 2] as string;
      const top = (u: number) => high * (1 + 0.09 * Math.sin(u * Math.PI));
      for (const isIn of [false, true])
        b.part.add(
          'gloss',
          sheet(
            pick(b.detail, 6, 3, 1),
            2,
            (u, v) => place(from + (to - from) * u, top(u) * v, isIn ? thick : 0),
            isIn,
          ),
          { colour },
        );
    }
  }
}

export function popcorn(detail: Detail): Part {
  const b = small(detail);
  const box = b.fresh();
  stripedBox(box, { foot: 0.036, mouth: 0.054, high: 0.13, stripes: 5 }, [PAINT.red, PAINT.white]);
  b.part.join(box.part, { at: [0, -0.07, 0] });
  b.box('matte', [0, -0.066, 0], [0.07, 0.006, 0.07], PAINT.white);
  b.ball('matte', [0, 0.055, 0], [0.05, 0.03, 0.05], '#f0d48a');
  for (const index of upTo(pick(detail, 32, 22, 0))) {
    const angle = index * 2.4;
    const out = Math.sqrt((index + 0.4) / pick(detail, 32, 22, 1)) * 0.049;
    kernel(
      b,
      [Math.sin(angle) * out, 0.088 - out * out * 9 + random() * 0.008, Math.cos(angle) * out],
      0.0125,
      index % 3 ? '#fff4d2' : '#ffe6a3',
    );
  }
  return b.part;
}

/** A tall glass of layered fruit, with a slice of pineapple on its rim. */
export function smoothie(detail: Detail): Part {
  const b = small(detail);
  const layers = ['#ff8a3c', '#ffb03a', '#ffd24a', '#fff0b8'];
  const wide = (y: number) => 0.027 + 0.018 * ((y + 0.06) / 0.14) ** 0.7;
  layers.forEach((colour, index) => {
    const [from, to] = [-0.055 + index * 0.032, -0.055 + (index + 1) * 0.032];
    b.turned(
      'gloss',
      [0, 0, 0],
      [
        [wide(from), from],
        [wide((from + to) / 2), (from + to) / 2],
        [wide(to), to],
      ],
      colour,
    );
  });
  b.turned(
    'glass',
    [0, 0, 0],
    [
      [0, -0.07],
      [0.032, -0.07],
      [0.033, -0.062],
      [0.024, -0.055],
      [0.027, -0.05],
    ],
    '#dff1f5',
  );
  b.hoop('gloss', [0, 0.074, 0], [0.0445, 0.0028], '#ffffff', [HALF, 0, 0]);
  b.dome('gloss', [0, 0.072, 0], [0.042, 0.022, 0.042], '#fff4cf');
  // The straw, a slice of pineapple with its skin on, and a cherry.
  b.rod('gloss', [0.008, 0.07, -0.01], [0.026, 0.17, -0.022], 0.0046, '#e2486f');
  b.can(
    'gloss',
    [-0.036, 0.093, 0.008],
    [0.034, 0.034, 0.01],
    '#ffd23f',
    [HALF, 0.35, 0],
    pick(detail, 20, 10, 6),
  );
  b.hoop('matte', [-0.036, 0.093, 0.008], [0.034, 0.005], '#b8782c', [0, 0.35, 0]);
  b.can('gloss', [-0.036, 0.093, 0.0085], [0.01, 0.01, 0.0115], '#f2a92c', [HALF, 0.35, 0], 10);
  b.ball('gloss', [0.012, 0.1, 0.018], 0.0125, '#d9263a');
  if (detail === 0)
    b.twig(
      'leaf',
      [
        [0.012, 0.11, 0.018],
        [0.016, 0.13, 0.02],
        [0.026, 0.143, 0.02],
      ],
      0.0014,
      '#4a7a34',
    );
  return b.part;
}

/** Tea with leaves of mint, in a cup with a handle and a saucer to match. */
export function mintTea(detail: Detail): Part {
  const b = small(detail);
  const [green, gold, china] = ['#4fae95', PAINT.gold, '#fbf6ea'];
  b.turned(
    'gloss',
    [0, -0.05, 0],
    [
      [0, 0],
      [0.03, 0],
      [0.034, 0.004],
      [0.066, 0.014],
      [0.068, 0.018],
      [0.064, 0.019],
      [0.03, 0.01],
      [0, 0.01],
    ],
    china,
  );
  b.turned(
    'gloss',
    [0, -0.038, 0],
    [
      [0.02, 0],
      [0.022, 0.006],
      [0.035, 0.022],
      [0.043, 0.055],
      [0.046, 0.082],
      [0.044, 0.084],
      [0.041, 0.08],
      [0.04, 0.074],
    ],
    green,
  );
  b.can('gloss', [0, 0.034, 0], [0.0405, 0.0405, 0.004], '#c9a24a');
  b.hoop('gold', [0, 0.045, 0], [0.045, 0.0018], gold, [HALF, 0, 0]);
  b.hoop('gloss', [0.052, 0.012, 0], [0.018, 0.0045], green, [0, 0, 0]);
  if (detail < 2)
    for (const [x, , z] of circle(6, 0.0375, 0))
      b.ball('gloss', [x * 1.02, 0.0, z * 1.02], [0.007, 0.011, 0.007], china);
  // Mint floats on the top, and steam curls up from it.
  for (const [index, [x, y, z]] of circle(5, 0.013, 0.043).entries())
    b.ball('leaf', [x, y, z], [0.008, 0.0035, 0.017], index % 2 ? '#5fc04e' : '#46a83e', [
      -0.4,
      (index / 5) * TAU,
      0,
    ]);
  if (detail === 0)
    for (const side of [-1, 1])
      b.part.add(
        'gloss',
        sweep({
          path: upTo(9).map(
            (step) =>
              [side * 0.02 + Math.sin(step * 0.95) * 0.007, 0.055 + step * 0.0085, 0] as const,
          ),
          rows: 16,
          sides: 6,
          radius: (along) => 0.0006 + 0.0032 * Math.sin(Math.min(1, along) * Math.PI),
        }),
        { colour: '#ffffff' },
      );
  return b.part;
}

/** A band with a small umbrella on it. The top of the neck is at the origin. */
export function umbrellaHat(detail: Detail, colours: readonly string[]): Part {
  const b = small(detail);
  const panels = 8;
  b.turned(
    'cloth',
    [0, BROW, 0],
    [
      [0.121, 0],
      [0.123, 0.03],
      [0.118, 0.032],
    ],
    colours[0] as string,
  );
  const top = BROW + 0.17;
  for (const [x, , z] of circle(4, 0.118, 0, 0.4))
    b.rod('metal', [x, BROW + 0.02, z], [0, top - 0.015, 0], 0.004, '#d5dade');
  for (const panel of upTo(panels)) {
    const start = (panel / panels) * TAU;
    b.part.add(
      'cloth',
      sheet(pick(detail, 5, 3, 1), pick(detail, 6, 3, 2), (u, v) => {
        const angle = start + (u * TAU) / panels;
        // The edge dips between its ribs.
        const out = 0.285 * (1 - v) * (1 - 0.07 * Math.sin(u * Math.PI) * (1 - v));
        return [Math.sin(angle) * out, top + 0.075 * (1 - (1 - v) ** 2), Math.cos(angle) * out];
      }),
      { colour: colours[panel % colours.length] as string },
    );
    b.bead('gold', [Math.sin(start) * 0.286, top, Math.cos(start) * 0.286], 0.0075, PAINT.gold);
  }
  b.can('gold', [0, top + 0.09, 0], [0.004, 0.011, 0.034], PAINT.gold, undefined, 8);
  return b.part;
}

/** A plump mole in dungarees that faces -Z, with its middle at the origin. */
export function cuddlyMole(detail: Detail, isDressed = true): Part {
  const part = new Part();
  const cell = pick(detail, 0.0075, 0.014, 0.034);
  const [fur, pink, blue] = ['#5d5068', '#f2a0a4', '#3f78c2'];
  const body = blend(
    0.022,
    egg([0, -0.03, 0], [0.068, 0.076, 0.06]),
    egg([0, 0.066, -0.006], [0.054, 0.052, 0.052]),
    limb([0, 0.066, -0.03], [0, 0.058, -0.078], 0.032, 0.017),
    mirrored(limb([0.05, 0.004, -0.012], [0.082, -0.022, -0.046], 0.021, 0.021)),
    mirrored(ball([0.034, -0.094, -0.026], 0.024)),
  );
  part.add(
    'matte',
    sculpt(body, [-0.12, -0.14, -0.12], [0.12, 0.14, 0.08], cell, (x, y) =>
      isDressed && Math.abs(x) < 0.064 && y < -0.022 && y > -0.084 ? blue : fur,
    ),
  );
  const b = new Brush(detail, part, pick(detail, 0, 0.008, 0.03));
  b.ball('gloss', [0, 0.06, -0.097], [0.017, 0.014, 0.012], pink);
  for (const side of [-1, 1]) {
    // Broad pink hands with claws, for digging.
    b.ball('matte', [side * 0.088, -0.026, -0.062], [0.026, 0.02, 0.012], pink, [
      0,
      side * -0.4,
      side * 0.3,
    ]);
    for (const claw of upTo(4))
      b.bead(
        'gloss',
        [side * (0.074 + claw * 0.0105), -0.01 + Math.sin(claw) * 0.003, -0.071 + claw * 0.003],
        0.0052,
        '#fff3e2',
      );
    b.ball('matte', [side * 0.036, -0.104, -0.052], [0.023, 0.014, 0.03], pink);
    b.twig(
      'gloss',
      [
        [side * 0.012, 0.056, -0.09],
        [side * 0.036, 0.06, -0.094],
      ],
      0.0011,
      '#2a2230',
    );
    b.twig(
      'gloss',
      [
        [side * 0.012, 0.05, -0.09],
        [side * 0.034, 0.045, -0.092],
      ],
      0.0011,
      '#2a2230',
    );
    if (isDressed) {
      b.twig(
        'cloth',
        [
          [side * 0.03, -0.026, -0.058],
          [side * 0.036, 0.012, -0.05],
          [side * 0.034, 0.024, -0.02],
          [side * 0.03, 0.0, 0.052],
        ],
        0.0065,
        blue,
      );
      b.bead('gold', [side * 0.03, -0.024, -0.064], 0.006, PAINT.gold);
    }
  }
  eyes(part, [0.022, 0.085, -0.052], 0.0072, detail);
  if (isDressed)
    b.box('cloth', [0, -0.046, -0.0605], [0.034, 0.024, 0.006], '#33639f', [0.1, 0, 0]);
  return part;
}
