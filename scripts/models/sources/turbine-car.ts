import { cutout, polygon } from '../kit/buildings.ts';
import { cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook, Flat } from '../kit/coaster.ts';
import { drum, hoop, lined, wire } from '../kit/coasters.ts';
import { lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [WHITE, BLUE, DEEP, ORANGE, GLOW] = ['#eef4f5', '#1f7fb8', '#12405e', '#f39a2b', '#2fc4ff'];
const LOOK: CarLook = {
  style: 'launched',
  frame: '#26353d',
  wheel: ORANGE,
  seat: DEEP,
  padding: '#2b6f97',
  bar: ORANGE,
  holds: 'shoulder',
  floor: 0.74,
};

/** Curved blades round a hub, facing -Z. They twist from the root to the tip. */
function fan(
  part: Part,
  [x, y, z]: readonly [number, number, number],
  [root, tip]: readonly [number, number],
  count: number,
  colour: string,
  detail: Detail,
): void {
  const steps = pick(detail, 6, 3, 1);
  for (let blade = 0; blade < count; blade++) {
    const start = (blade / count) * Math.PI * 2;
    for (const flip of [false, true]) {
      part.add(
        'metal',
        sheet(
          pick(detail, 4, 2, 1),
          steps,
          (u, v) => {
            const radius = root + (tip - root) * v;
            const angle = start + v * 0.5 + (u - 0.5) * (0.34 + 0.12 * v);
            return [
              x + Math.cos(angle) * radius,
              y + Math.sin(angle) * radius,
              z + (u - 0.5) * (0.2 - v * 0.07),
            ];
          },
          flip,
        ),
        { colour },
      );
    }
  }
}

function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  // Blue below and white above, like a full tank.
  const paint = (_x: number, y: number): string => (y > 0.42 ? WHITE : BLUE);
  part.add(
    'gloss',
    cowl(
      Array.from({ length: 9 }, (_, index) => {
        const z = -1.54 + (index * 3.08) / 8;
        const end = Math.abs(z / 1.54) ** 3;
        return [z, 0.93 - end * 0.13, 0.05 + end * 0.06, 1.36 - end * 0.1] as const;
      }),
      detail,
      3.2,
      { from: 0.468, to: 1.032 },
    ),
    { colour: lined(paint, DEEP) },
  );
  for (const z of [-1.42, 0.14, 1.42]) {
    part.add('gloss', rounded([1.52, 0.54, 0.08], 0.035, detail), {
      at: [0, 0.5, z],
      colour: WHITE,
    });
  }
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          [side * 0.79, 0.87, -1.52],
          [side * 0.92, 0.89, -0.8],
          [side * 0.93, 0.89, 0],
          [side * 0.92, 0.89, 0.8],
          [side * 0.79, 0.87, 1.52],
        ],
        0.035,
        detail,
      ),
      { colour: ORANGE },
    );
    part.add(
      'gloss',
      tube(
        Array.from({ length: 7 }, (_, index) => {
          const z = -1.53 + index * 0.51;
          return [side * (0.925 - Math.abs(z / 1.54) ** 3 * 0.13), 0.43, z] as const;
        }),
        0.03,
        detail,
      ),
      { colour: ORANGE },
    );
    // A small impeller, like the badge on a pump.
    const badge = new Part();
    drum(badge, 'metal', [0, 0, 0], 0.27, 0.05, '#cfd9dc', detail);
    drum(badge, 'glow', [0, 0, 0.02], 0.22, 0.04, GLOW, detail);
    for (let blade = 0; blade < 7; blade++) {
      const angle = (blade / 7) * Math.PI * 2;
      const at = (out: number, turn: number): Flat => [
        Math.cos(angle + turn) * out,
        Math.sin(angle + turn) * out,
      ];
      badge.add(
        'gloss',
        cutout(
          polygon([at(0.06, -0.5), at(0.22, 0.25), at(0.22, 0.6), at(0.06, 0.6)]),
          0.03,
          detail,
        ),
        {
          at: [0, 0, 0.035],
          colour: DEEP,
        },
      );
    }
    drum(badge, 'gloss', [0, 0, 0.055], 0.075, 0.05, ORANGE, detail);
    part.join(badge, { at: [side * 0.925, 0.52, 0.1], turn: [0, (side * Math.PI) / 2, 0] });
  }
  return part;
}

/** The runner of a turbine: a pointed hub with blades, inside a white ring. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-2.0, 0.46, 0.1, 1.06],
        [-1.8, 0.62, 0.08, 1.04],
        [-1.5, 0.79, 0.1, 1.02],
      ],
      detail,
      2.4,
    ),
    { colour: (_x, y) => (y > 0.5 ? WHITE : y > 0.45 ? ORANGE : BLUE) },
  );
  part.add(
    'gloss',
    lathe(
      [
        [0.47, 0],
        [0.55, 0.05],
        [0.57, 0.2],
        [0.54, 0.38],
        [0.5, 0.42],
        [0.46, 0.38],
        [0.45, 0],
      ],
      pick(detail, 40, 18, 9),
    ),
    {
      at: [0, 0.6, -1.96],
      turn: [-Math.PI / 2, 0, 0],
      colour: (_x, y) => (y > 0.3 ? ORANGE : WHITE),
    },
  );
  drum(part, 'glow', [0, 0.6, -2.02], 0.45, 0.04, GLOW, detail);
  fan(part, [0, 0.6, -2.24], [0.15, 0.45], pick(detail, 11, 9, 6), '#dfe8ea', detail);
  part.add(
    'gloss',
    lathe(
      [
        [0.2, 0],
        [0.21, 0.25],
        [0.17, 0.48],
        [0.09, 0.66],
        [0, 0.74],
      ],
      pick(detail, 26, 12, 6),
    ),
    { at: [0, 0.6, -2.02], turn: [-Math.PI / 2, 0, 0], colour: ORANGE },
  );
  if (detail < 2) {
    // The white swirl that shows when a hub is turning.
    part.add(
      'gloss',
      wire(
        Array.from({ length: 22 }, (_, index) => {
          const share = index / 21;
          const angle = share * Math.PI * 3;
          const radius = 0.202 * Math.sqrt(1 - share ** 1.8) + 0.012;
          return [
            Math.cos(angle) * radius,
            0.6 + Math.sin(angle) * radius,
            -2.28 - share * 0.46,
          ] as const;
        }),
        0.016,
        detail,
      ),
      { colour: WHITE },
    );
  }
  return part;
}

/** Water leaves through a nozzle, in a bright swirl. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [1.5, 0.79, 0.1, 1.02],
        [1.75, 0.64, 0.14, 1.02],
        [1.95, 0.5, 0.18, 1.0],
      ],
      detail,
      2.4,
    ),
    { colour: (_x, y) => (y > 0.5 ? WHITE : y > 0.45 ? ORANGE : BLUE) },
  );
  part.add('gloss', hoop(0.41, 0.07, detail), { at: [0, 0.59, 1.98], colour: ORANGE });
  drum(part, 'glow', [0, 0.59, 1.97], 0.38, 0.06, GLOW, detail);
  const jets = pick(detail, 6, 4, 2);
  for (let jet = 0; jet < jets; jet++) {
    part.add(
      jet % 2 ? 'glow' : 'glass',
      wire(
        Array.from({ length: 9 }, (_, index) => {
          const share = index / 8;
          const angle = (jet / jets) * Math.PI * 2 + share * 2.6;
          const radius = 0.29 * (1 - share * 0.75);
          return [
            Math.cos(angle) * radius,
            0.59 + Math.sin(angle) * radius,
            1.98 + share * 0.62,
          ] as const;
        }),
        0.05,
        detail,
      ),
      { colour: jet % 2 ? '#bff0ff' : GLOW },
    );
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.5,
} satisfies ModelSource;
