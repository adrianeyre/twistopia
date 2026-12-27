import { Brush, HALF, curved, outline, upTo } from './brush.ts';
import type { Flat, Point } from './brush.ts';
import { CatmullRomCurve3, Vector3 } from 'three';
import { pick } from './part.ts';
import { sweep } from './plants.ts';
import { ball, blend, carve, egg, limb, mirrored } from './sculpt.ts';

/** Dragons, in pieces that a Ride can put together and move. */

export interface Hide {
  readonly scales: string;
  readonly dark: string;
  readonly belly: string;
  readonly horn: string;
  readonly eye: string;
}

/** A long body, neck or tail through some points, with a pale belly and a row of spines. */
export function serpent(
  brush: Brush,
  path: readonly Point[],
  radius: (along: number) => number,
  hide: Hide,
  { spines = 12, rows = path.length * 5, sides = 14, spine = 0.5, belly = true } = {},
): void {
  const { detail } = brush;
  const curve = new CatmullRomCurve3(path.map((point) => new Vector3(...point)));
  const middles = upTo(41).map((step) => curve.getPointAt(step / 40));
  brush.part.add(
    'gloss',
    sweep({
      path: path as Point[],
      rows: pick(detail, rows, Math.round(rows * 0.55), Math.round(rows * 0.25)),
      sides: pick(detail, sides, Math.round(sides * 0.6), 5),
      radius: (along) => radius(along),
    }),
    {
      colour: (x, y, z) => {
        let [least, near] = [Infinity, middles[0] as Vector3];
        for (const middle of middles) {
          const away = (middle.x - x) ** 2 + (middle.y - y) ** 2 + (middle.z - z) ** 2;
          if (away < least) [least, near] = [away, middle];
        }
        const low = (y - near.y) / Math.max(0.01, Math.sqrt(least));
        if (belly && low < -0.45) return hide.belly;
        return Math.sin(x * 9 + y * 7) * Math.sin(z * 9 - y * 5) > 0.3 ? hide.dark : hide.scales;
      },
    },
  );
  for (const index of upTo(pick(detail, spines, Math.round(spines * 0.6), 0))) {
    const along = (index + 0.5) / pick(detail, spines, Math.round(spines * 0.6), 1);
    const at = curve.getPointAt(along);
    const way = curve.getTangentAt(along);
    const size = radius(along);
    // The spine stands as nearly upright as it can on a body that may be climbing.
    const up = new Vector3(0, 1, 0).addScaledVector(way, -way.y);
    if (up.length() < 0.2) up.set(-way.x, 0, -way.z).negate();
    up.normalize();
    brush.part.add('gloss', new Brush(detail).spike(size * spine * 0.6, size * spine * 1.6), {
      at: [at.x + up.x * size * 1.25, at.y + up.y * size * 1.25, at.z + up.z * size * 1.25],
      turn: [Math.atan2(up.z, Math.hypot(up.x, up.y)), 0, -Math.atan2(up.x, up.y)],
      colour: hide.horn,
    });
  }
}

/** A dragon's head without its lower jaw. Its neck joins at the origin, and it faces +Z. */
export function dragonHead(brush: Brush, hide: Hide, { cell = 0.07, isAsleep = false } = {}): void {
  brush.form(
    'gloss',
    carve(
      0.02,
      blend(
        0.12,
        egg([0, 0.12, 0.2], [0.34, 0.3, 0.4]),
        egg([0, 0.02, 0.74], [0.22, 0.15, 0.42]),
        mirrored(ball([0.12, 0.12, 1.06], 0.09)),
        mirrored(limb([0.16, 0.36, 0.42], [0.27, 0.36, 0.1], 0.07, 0.08)),
        limb([0, 0, 0], [0, -0.02, -0.25], 0.27, 0.24),
      ),
      mirrored(ball([0.13, 0.16, 1.15], 0.045)),
    ),
    [-0.5, -0.35, -0.5],
    [0.5, 0.6, 1.3],
    cell,
    (x, y, z) => {
      if (y < -0.08) return hide.belly;
      return Math.sin(x * 14) * Math.sin(z * 12 + y * 9) > 0.35 ? hide.dark : hide.scales;
    },
  );
  for (const side of [-1, 1]) {
    // Horns sweep back, and frills stand out behind the cheeks.
    brush.part.add(
      'gloss',
      sweep({
        path: [
          [side * 0.17, 0.36, 0.05],
          [side * 0.26, 0.62, -0.18],
          [side * 0.33, 0.78, -0.52],
          [side * 0.29, 0.98, -0.8],
        ],
        rows: pick(brush.detail, 10, 6, 3),
        sides: pick(brush.detail, 8, 6, 3),
        radius: (along) => 0.085 * (1 - along) + 0.008,
      }),
      { colour: hide.horn },
    );
    const frill = outline([
      [0, -0.14],
      [0.36, -0.2],
      [0.27, 0],
      [0.42, 0.12],
      [0.24, 0.2],
      [0.3, 0.36],
      [0, 0.2],
    ]);
    brush.cut('gloss', frill, 0.03, [side * 0.28, 0.08, 0.02], hide.belly, [
      0,
      side > 0 ? 0.7 : Math.PI - 0.7,
      0,
    ]);
    if (isAsleep) {
      brush.ball('gloss', [side * 0.265, 0.2, 0.42], [0.06, 0.075, 0.1], hide.dark);
    } else {
      brush.ball('glow', [side * 0.255, 0.215, 0.45], [0.075, 0.085, 0.1], hide.eye);
      brush.ball('gloss', [side * 0.305, 0.215, 0.48], [0.03, 0.075, 0.03], '#16100c');
    }
    for (const tooth of upTo(4)) {
      brush.part.add('gloss', new Brush(brush.detail).spike(0.03, tooth === 0 ? 0.17 : 0.1), {
        at: [side * (0.13 + tooth * 0.022), -0.14, 1.04 - tooth * 0.15],
        turn: [Math.PI, 0, 0],
        colour: '#fbf4dc',
      });
    }
  }
}

/** The lower jaw, which hinges at the origin. Put it at 0, -0.08, 0.3 on the head. */
export function dragonJaw(brush: Brush, hide: Hide, cell = 0.06): void {
  brush.form(
    'gloss',
    blend(
      0.06,
      limb([0, 0, 0], [0, -0.07, 0.68], 0.16, 0.11),
      egg([0, -0.04, 0], [0.24, 0.1, 0.18]),
    ),
    [-0.32, -0.28, -0.25],
    [0.32, 0.16, 0.9],
    cell,
    (_x, y) => (y > 0.03 ? '#a83a44' : y > -0.07 ? hide.scales : hide.belly),
  );
  brush.ball('gloss', [0, 0.05, 0.42], [0.07, 0.03, 0.26], '#e8707a');
  for (const side of [-1, 1]) {
    for (const tooth of upTo(4)) {
      brush.part.add('gloss', new Brush(brush.detail).spike(0.025, 0.1), {
        at: [side * (0.075 + tooth * 0.018), 0.07, 0.66 - tooth * 0.14],
        colour: '#fbf4dc',
      });
    }
  }
}

/** A wing that hinges at the origin, spread to +X, with its flat side to +Z. About 3 m long. */
export function dragonWing(brush: Brush, hide: Hide): void {
  const [shoulder, wrist]: [Flat, Flat] = [
    [0, 0],
    [1.15, 1.15],
  ];
  const tips: Flat[] = [
    [3.1, 0.95],
    [2.75, -0.1],
    [1.85, -0.75],
    [0.75, -0.85],
  ];
  // The skin hangs in scallops between the fingers.
  const between = (a: Flat, b: Flat, pull: number): Flat => [
    (a[0] + b[0]) / 2 + (wrist[0] - (a[0] + b[0]) / 2) * pull,
    (a[1] + b[1]) / 2 + (wrist[1] - (a[1] + b[1]) / 2) * pull,
  ];
  const edge: Flat[] = [shoulder, [0.5, 0.75], wrist, [2.2, 1.25]];
  tips.forEach((tip, index) => {
    edge.push(tip);
    const next = tips[index + 1] ?? ([0.1, -0.5] as Flat);
    edge.push(between(tip, next, 0.3));
  });
  brush.cut('cloth', outline(edge), 0.03, [0, 0, -0.015], hide.belly);
  const bone = (points: Flat[], size: number) =>
    brush.hose(
      'gloss',
      points.map(([x, y]): Point => [x, y, 0]),
      size,
      hide.scales,
    );
  bone([shoulder, [0.45, 0.72], wrist], 0.1);
  tips.forEach((tip, index) => {
    const middle: Flat = [(wrist[0] + tip[0]) / 2 + 0.06, (wrist[1] + tip[1]) / 2 + 0.12];
    bone([wrist, middle, tip], 0.062 - index * 0.004);
  });
  brush.part.add('gloss', new Brush(brush.detail).spike(0.07, 0.36), {
    at: [wrist[0], wrist[1] + 0.2, 0],
    colour: hide.horn,
  });
}

/** An egg with spots. Its foot is at the origin. */
export function spottedEgg(
  brush: Brush,
  at: Point,
  high: number,
  shell: string,
  spot: string,
): void {
  brush.turned(
    'gloss',
    at,
    [
      [0, 0],
      [0.2, 0.05],
      [0.34, 0.24],
      [0.37, 0.42],
      [0.3, 0.68],
      [0.16, 0.92],
      [0, 1],
    ].map(([x, y]) => [(x as number) * high, (y as number) * high] as Flat),
    (x, y, z) =>
      Math.sin((x * 11) / high) * Math.sin((y * 13) / high) * Math.cos((z * 9) / high) > 0.3
        ? spot
        : shell,
  );
}

/** Coins, cups and gems on top of a round heap. */
export function treasure(brush: Brush, [x, y, z]: Point, size: Point, count: number): void {
  const [wide, high, deep] = size;
  brush.dome('gold', [x, y, z], size, '#e0a92f');
  const gems = ['#e0344a', '#3f9be0', '#3fc07a', '#b45ae0'];
  for (const index of upTo(pick(brush.detail, count, Math.round(count * 0.35), 0))) {
    const [angle, out] = [index * 2.4, Math.sqrt((index + 0.5) / count) * 0.98];
    const at: Point = [
      x + Math.sin(angle) * out * wide,
      y + Math.sqrt(1 - out * out) * high + 0.01,
      z + Math.cos(angle) * out * deep,
    ];
    if (index % 9 === 4) {
      brush.part.add('glow', new Brush(brush.detail).gem(0.09), {
        at: [at[0], at[1] + 0.03, at[2]],
        turn: [0.4, angle, 0.2],
        colour: gems[index % 4] as string,
      });
    } else if (index % 17 === 6) {
      brush.turned(
        'gold',
        at,
        [
          [0.08, 0],
          [0.02, 0.04],
          [0.02, 0.14],
          [0.09, 0.2],
          [0.1, 0.32],
          [0.07, 0.31],
          [0, 0.2],
        ],
        '#f0c860',
        [Math.cos(angle) * 0.4, 0, Math.sin(angle) * -0.4],
      );
    } else {
      brush.can(
        'gold',
        at,
        [0.075, 0.075, 0.02],
        index % 3 ? '#f2c14a' : '#ffd970',
        [Math.cos(angle) * out * 0.8, 0, -Math.sin(angle) * out * 0.8],
        8,
      );
    }
  }
}

/** A flame that lies along +Z from the origin, about one unit long. */
export function flame(brush: Brush, long: number): void {
  for (const [size, colour] of [
    [1, '#ff6a1f'],
    [0.72, '#ffa53a'],
    [0.42, '#fff0a0'],
  ] as const) {
    brush.turned(
      'glow',
      [0, 0, 0],
      [
        [0.02, 0],
        [0.1 * size, long * 0.2],
        [0.24 * size, long * (0.35 + size * 0.3)],
        [0.17 * size, long * (0.5 + size * 0.35)],
        [0, long * (0.55 + size * 0.45)],
      ],
      colour,
      [HALF, 0, 0],
    );
  }
}

/** A curled leaf-shaped ear or fin, for baby dragons. */
export const fin = (size: number) =>
  curved(
    [
      [0, -0.1 * size],
      [0.5 * size, 0.1 * size],
      [0.9 * size, 0.55 * size],
      [0.35 * size, 0.42 * size],
      [0, 0.25 * size],
    ],
    2,
  );
