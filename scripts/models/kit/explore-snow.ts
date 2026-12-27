import { Color, CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, rounded, sheet } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { bump, faceted } from './scenery.ts';

/** Shapes for cold places: snowy pines, drifts, icicles, crystals of ice and log cabins. */

type Point = [number, number, number];

export const SNOW = '#f4f8fd';
export const SHADOW = '#cfe0f2';
export const ICE = '#a9dcf2';

/** Snow with soft blue hollows. */
export const snowy = (x: number, y: number, z: number): Color =>
  new Color(SNOW).lerp(
    new Color(SHADOW),
    Math.max(0, 0.35 - 0.45 * bump(x * 0.8, y * 0.7, z * 0.8)),
  );

/** A pine whose branches droop under the snow that lies on them. */
export function snowPine(part: Part, [x, y, z]: Point, high: number, detail: Detail): void {
  const tiers = pick(detail, 6, 4, 2);
  const lobes = pick(detail, 9, 7, 6);
  bar(
    part,
    'wood',
    [x, y - 0.1, z],
    [x, y + high * 0.3, z],
    high * 0.028,
    '#6b4a35',
    detail === 0 ? 1 : 2,
  );
  for (let tier = 0; tier < tiers; tier++) {
    const share = tier / tiers;
    const low = y + high * (0.14 + share * 0.74);
    const tall = high * (0.42 - share * 0.16) * (detail === 2 ? 1.35 : 1);
    const wide = high * 0.27 * (1 - share * 0.8);
    const twist = tier * 1.1 + x;
    part.add(
      'leaf',
      sheet(lobes * pick(detail, 4, 2, 1), pick(detail, 5, 3, 1), (u, v): Point => {
        const angle = u * Math.PI * 2 + twist;
        const lobe = 1 + 0.17 * Math.cos(u * Math.PI * 2 * lobes) * (1 - v);
        const out = wide * (1 - v) ** 0.82 * lobe;
        const droop = (1 - v) ** 3 * tall * 0.14 * (1 + 0.6 * Math.cos(u * Math.PI * 2 * lobes));
        return [Math.sin(angle) * out, tall * v - droop, Math.cos(angle) * out];
      }),
      {
        at: [x, low, z],
        colour: (px, py, pz) => {
          const out = Math.hypot(px - x, pz - z) / wide;
          const rise = (py - low) / tall;
          const edge = out + rise * 0.7;
          return edge > 0.98 + 0.16 * bump(px * 5, py * 5, pz * 5)
            ? SNOW
            : rise > 0.35
              ? '#5f8f6c'
              : '#2f6447';
        },
        vary: 0.05,
      },
    );
  }
  if (detail === 2) return;
  part.add('matte', new SphereGeometry(high * 0.03, 8, 6), {
    at: [x, y + high * 1.0, z],
    size: [1, 1.5, 1],
    colour: SNOW,
  });
}

/** Points of ice along an edge, hanging down. */
export function icicles(
  part: Part,
  from: Point,
  to: Point,
  count: number,
  long: number,
  detail: Detail,
  material: 'gloss' | 'glow' = 'gloss',
): void {
  if (detail === 2) return;
  for (let index = 0; index < count; index += pick(detail, 1, 2, 4)) {
    const share = (index + 0.5) / count;
    const drop = long * (0.45 + 0.55 * Math.abs(Math.sin(index * 2.4 + from[0])));
    part.add(
      material,
      new CylinderGeometry(long * 0.09 + 0.012, 0.003, drop, detail === 0 ? 7 : 5, 1),
      {
        at: [
          from[0] + (to[0] - from[0]) * share,
          from[1] + (to[1] - from[1]) * share - drop / 2,
          from[2] + (to[2] - from[2]) * share,
        ],
        colour: '#d3effb',
      },
    );
  }
}

/** A cluster of six-sided ice crystals that lean away from each other. */
export function crystals(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  detail: Detail,
  { count = 6, material = 'glow' as 'glow' | 'gloss' | 'glass' } = {},
): void {
  const [dark, light] = [
    new Color(colour).multiplyScalar(0.55),
    new Color(colour).lerp(new Color('#ffffff'), 0.45),
  ];
  for (let index = 0; index < pick(detail, count, Math.ceil(count * 0.7), 2); index++) {
    const angle = index * 2.4 + x * 1.3;
    const lean = index === 0 ? 0.06 : 0.3 + 0.3 * ((index * 0.618) % 1);
    const high = size * (index === 0 ? 1.25 : 0.5 + 0.55 * ((index * 0.382) % 1));
    const wide = high * 0.17;
    const gem = new Part();
    gem.add(
      material,
      faceted(new CylinderGeometry(wide * 0.92, wide * 0.7, high * 0.76, 6, 1, true)),
      {
        at: [0, high * 0.38, 0],
        colour: (_x, _y, _z, { x: nx, z: nz }) =>
          dark.clone().lerp(light, 0.5 + 0.35 * nx + 0.3 * nz),
      },
    );
    gem.add(material, faceted(new CylinderGeometry(0, wide * 0.92, high * 0.24, 6, 1, true)), {
      at: [0, high * 0.88, 0],
      colour: (_x, _y, _z, { x: nx, z: nz }) =>
        dark.clone().lerp(light, 0.65 + 0.35 * nx + 0.3 * nz),
    });
    const out = index === 0 ? 0 : size * 0.16;
    part.join(gem, {
      at: [x + Math.sin(angle) * out, y - 0.04, z + Math.cos(angle) * out],
      turn: [Math.cos(angle) * lean, 0, -Math.sin(angle) * lean],
    });
  }
}

/** A cabin of round logs under a roof thick with snow. Its front, with the door, faces +Z. */
export function logCabin([wide, high, deep]: Point, detail: Detail): Part {
  const cabin = new Part();
  const rows = Math.round(high / 0.27);
  const thick = high / rows / 2;
  const [halfW, halfD] = [wide / 2, deep / 2];
  const tone = (row: number) => (row % 2 ? '#8a5a36' : '#7d4f2e');
  for (let row = 0; row < rows; row++) {
    const y = thick * (2 * row + 1);
    for (const side of [-1, 1]) {
      bar(
        cabin,
        'wood',
        [-halfW - 0.2, y, side * halfD],
        [halfW + 0.2, y, side * halfD],
        thick * 1.06,
        tone(row),
        detail === 0 ? 1 : 2,
      );
      bar(
        cabin,
        'wood',
        [side * halfW, y + thick * 0.5, -halfD - 0.2],
        [side * halfW, y + thick * 0.5, halfD + 0.2],
        thick * 1.06,
        tone(row + 1),
        detail === 0 ? 1 : 2,
      );
    }
  }
  const peak = high + deep * 0.42;
  // Gables of boards at each end, then the roof with its blanket of snow.
  for (const side of [-1, 1])
    for (let board = 0; board < pick(detail, 7, 4, 2); board++) {
      const count = pick(detail, 7, 4, 2);
      const at = ((board + 0.5) / count - 0.5) * deep;
      const tall = (peak - high) * (1 - Math.abs(at) / halfD) + 0.1;
      cabin.box(
        'wood',
        [0.08, tall, deep / count - 0.02],
        { at: [side * halfW, high + tall / 2, at], colour: tone(board), vary: 0.08 },
        9,
      );
    }
  for (const side of [-1, 1]) {
    const surface =
      (lift: number, over: number) =>
      (u: number, v: number): Point => {
        const out = halfD + over;
        const sag = 0.05 * Math.sin(u * 9 + side);
        const round = Math.min(1, v * 6) ** 0.5;
        return [
          (u - 0.5) * (wide + over * 2) * side,
          high -
            (over / halfD) * (peak - high) +
            (peak - high) * (1 + over / halfD) * v +
            lift * round +
            (lift > 0.1 ? sag * round : 0),
          side * out * (1 - v),
        ];
      };
    const [a, b] = [pick(detail, 14, 6, 2), pick(detail, 8, 5, 2)];
    cabin.add('wood', sheet(a, b, surface(0.02, 0.42)), { colour: '#5f3d25' });
    cabin.add('wood', sheet(a, b, surface(-0.06, 0.42), true), { colour: '#5f3d25' });
    cabin.add('matte', sheet(a, b, surface(0.3, 0.46)), { colour: snowy });
    icicles(
      cabin,
      [-halfW - 0.3, high - 0.2, side * (halfD + 0.45)],
      [halfW + 0.3, high - 0.2, side * (halfD + 0.45)],
      Math.round(wide * 4),
      0.34,
      detail,
    );
  }
  // Door and windows.
  cabin.add('wood', rounded([0.95, 1.9, 0.12], 0.04, detail), {
    at: [0, 0.95, halfD + thick],
    colour: '#a3392c',
  });
  cabin.add('wood', rounded([1.15, 2.02, 0.08], 0.04, detail), {
    at: [0, 1.0, halfD + thick],
    colour: '#5f3d25',
  });
  if (detail < 2)
    cabin.add('gold', new SphereGeometry(0.05, 8, 6), {
      at: [0.34, 0.95, halfD + thick + 0.08],
      colour: PAINT.gold,
    });
  const panes: [Point, number][] = [
    [[-halfW * 0.62, high * 0.58, halfD + thick], 0],
    [[halfW * 0.62, high * 0.58, halfD + thick], 0],
    [[halfW + thick, high * 0.58, 0], Math.PI / 2],
    [[-halfW - thick, high * 0.58, 0], -Math.PI / 2],
  ];
  for (const [at, turn] of panes) {
    const window = new Part();
    window.add('gloss', rounded([0.96, 0.86, 0.12], 0.03, detail), { colour: PAINT.white });
    window.add('bulb', rounded([0.78, 0.68, 0.06], 0.02, detail), {
      at: [0, 0, 0.05],
      colour: '#ffd98a',
    });
    if (detail < 2) {
      window.box('gloss', [0.05, 0.7, 0.05], { at: [0, 0, 0.08], colour: PAINT.white });
      window.box('gloss', [0.8, 0.05, 0.05], { at: [0, 0, 0.08], colour: PAINT.white });
      window.add('matte', rounded([1.04, 0.1, 0.2], 0.05, detail), {
        at: [0, -0.44, 0.08],
        colour: SNOW,
      });
    }
    cabin.join(window, { at, turn: [0, turn, 0] });
  }
  // A stone chimney.
  cabin.box('matte', [0.55, 1.5, 0.55], {
    at: [halfW * 0.55, peak - 0.1, -halfD * 0.45],
    colour: '#8d8a88',
  });
  cabin.add('matte', rounded([0.72, 0.2, 0.72], 0.08, detail), {
    at: [halfW * 0.55, peak + 0.7, -halfD * 0.45],
    colour: SNOW,
  });
  return cabin;
}

/** A lump of snow with a soft edge, such as a drift against a wall. */
export function drift(
  part: Part,
  [x, y, z]: Point,
  [wide, high, deep]: Point,
  detail: Detail,
): void {
  part.add(
    'matte',
    sheet(pick(detail, 22, 12, 7), pick(detail, 6, 4, 2), (u, v): Point => {
      const angle = u * Math.PI * 2;
      const edge = 1 + 0.12 * Math.sin(angle * 3 + x);
      return [
        Math.sin(angle) * wide * (1 - v) * edge,
        high * Math.sin((v * Math.PI) / 2),
        Math.cos(angle) * deep * (1 - v) * edge,
      ];
    }),
    { at: [x, y, z], colour: snowy },
  );
}
