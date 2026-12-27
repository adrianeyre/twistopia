import { ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';
import type { Point } from './coaster.ts';
import { bar, lathe, rounded, tube } from './fairground.ts';
import { pick, random } from './part.ts';
import type { Detail, Part } from './part.ts';
import { bareTree } from './masonry.ts';

/** Paper lanterns, stone lanterns and blossom, for a garden where dragons fly. */

const GOLD = '#e0ac3a';

/** A paper lantern that hangs from the point given, and glows. It is about 1 m tall at size 1. */
export function paperLantern(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  detail: Detail,
  kind: 'round' | 'long' = 'round',
): void {
  const wide = kind === 'round' ? 0.36 : 0.22;
  const high = kind === 'round' ? 0.5 : 0.68;
  const middle = y - (0.16 + high / 2) * size;
  const ribs = pick(detail, 8, 5, 3);
  const outline: [number, number][] = [];
  for (let rib = 0; rib <= ribs; rib++) {
    const up = rib / ribs;
    const bulge = 0.42 + 0.58 * Math.sin(Math.PI * up) ** 0.6;
    outline.push([wide * bulge, (up - 0.5) * high]);
    // The paper goes in a little between one hoop and the next.
    if (rib < ribs && detail === 0)
      outline.push([
        wide * (0.42 + 0.58 * Math.sin((Math.PI * (rib + 0.5)) / ribs) ** 0.6) * 0.93,
        ((rib + 0.5) / ribs - 0.5) * high,
      ]);
  }
  part.add('glow', lathe(outline, pick(detail, 14, 8, 5)), { at: [x, middle, z], size, colour });
  if (detail === 2) return;
  for (const side of [-1, 1])
    part.add(
      'gold',
      new CylinderGeometry(
        wide * 0.46 * size,
        wide * 0.46 * size,
        0.07 * size,
        pick(detail, 14, 8, 5),
      ),
      {
        at: [x, middle + side * (high / 2 + 0.02) * size, z],
        colour: GOLD,
      },
    );
  bar(part, 'metal', [x, y, z], [x, middle + (high / 2) * size, z], 0.012, '#4a3530', 2);
  const low = middle - (high / 2 + 0.05) * size;
  part.add('gloss', new SphereGeometry(0.05 * size, 8, 6), {
    at: [x, low - 0.03 * size, z],
    colour: GOLD,
  });
  part.add('cloth', new ConeGeometry(0.06 * size, 0.3 * size, pick(detail, 9, 5, 4)), {
    at: [x, low - 0.2 * size, z],
    colour: '#d9382f',
  });
}

/** A string between two points that sags, with lanterns along it. */
export function lanternString(
  part: Part,
  from: Point,
  to: Point,
  {
    sag,
    count,
    size,
    colours,
  }: { sag: number; count: number; size: number; colours: readonly string[] },
  detail: Detail,
): void {
  const at = (share: number): Point => [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share - sag * 4 * share * (1 - share),
    from[2] + (to[2] - from[2]) * share,
  ];
  part.add('matte', tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.02, 2), { colour: '#4a3530' });
  for (let index = 0; index < count; index++)
    paperLantern(
      part,
      at((index + 0.5) / count),
      size,
      colours[index % colours.length] as string,
      detail,
      index % 3 === 1 ? 'long' : 'round',
    );
}

/** A carved stone lantern with a light in it, as beside a pond. */
export function stoneLantern(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const stone = '#a3a698';
  const sides = 6;
  const layer = (top: number, low: number, high: number, up: number, colour = stone) =>
    part.add('matte', new CylinderGeometry(top * size, low * size, high * size, sides), {
      at: [x, y + (up + high / 2) * size, z],
      colour,
    });
  layer(0.3, 0.38, 0.16, 0);
  layer(0.12, 0.17, 0.62, 0.16);
  layer(0.34, 0.2, 0.14, 0.78);
  part.add('glow', new CylinderGeometry(0.2 * size, 0.2 * size, 0.3 * size, sides), {
    at: [x, y + 1.07 * size, z],
    colour: '#ffd98a',
  });
  if (detail < 2)
    for (let post = 0; post < sides; post++) {
      const angle = ((post + 0.5) / sides) * Math.PI * 2;
      part.box('matte', [0.06 * size, 0.3 * size, 0.06 * size], {
        at: [x + Math.sin(angle) * 0.23 * size, y + 1.07 * size, z + Math.cos(angle) * 0.23 * size],
        turn: [0, angle, 0],
        colour: stone,
      });
    }
  layer(0.1, 0.46, 0.24, 1.22);
  part.add('matte', new SphereGeometry(0.09 * size, 9, 7), {
    at: [x, y + 1.5 * size, z],
    colour: stone,
  });
}

/** A twisted tree in flower. */
export function blossom(
  part: Part,
  [x, y, z]: Point,
  high: number,
  colours: readonly string[],
  detail: Detail,
  start = 0,
): void {
  bareTree(part, [x, y, z], high, '#5a4038', detail === 0 ? 1 : 2, start);
  const clouds = pick(detail, 9, 7, 5);
  for (let cloud = 0; cloud < clouds; cloud++) {
    const angle = cloud * 2.4 + start;
    const out = cloud === 0 ? 0 : high * (0.17 + 0.12 * (cloud % 3));
    const middle: Point = [
      x + Math.cos(angle) * out,
      y + high * (0.72 + 0.09 * Math.sin(cloud * 1.7)),
      z + Math.sin(angle) * out,
    ];
    const radius = high * (0.17 + 0.03 * (cloud % 2));
    part.add('leaf', new SphereGeometry(radius, pick(detail, 12, 8, 6), pick(detail, 8, 6, 4)), {
      at: middle,
      size: [1, 0.62, 1],
      colour: colours[cloud % colours.length] as string,
    });
    const petals = pick(detail, 26, 10, 0);
    for (let petal = 0; petal < petals; petal++) {
      const [turn, up] = [petal * 2.4, 1 - (petal / petals) * 1.7];
      const round = Math.sqrt(Math.max(0, 1 - up * up));
      part.box(
        'leaf',
        [radius * 0.32, radius * 0.05, radius * 0.32],
        {
          at: [
            middle[0] + Math.cos(turn) * round * radius * 1.03,
            middle[1] + up * radius * 0.65,
            middle[2] + Math.sin(turn) * round * radius * 1.03,
          ],
          turn: [random() * 1.6, turn, random() * 1.6],
          colour: colours[(petal + cloud) % colours.length] as string,
          vary: 0.08,
        },
        9,
      );
    }
  }
}

/** A low bridge with a round back, along X. */
export function moonBridge(
  part: Part,
  [x, y, z]: Point,
  long: number,
  wide: number,
  high: number,
  detail: Detail,
): void {
  const steps = pick(detail, 18, 12, 6);
  const at = (share: number, up = 0): readonly [number, number] => [
    x + (share - 0.5) * long,
    y + Math.sin(Math.PI * share) * high + up,
  ];
  for (let step = 0; step < steps; step++) {
    const [a, b] = [at(step / steps), at((step + 1) / steps)];
    part.add(
      'gloss',
      rounded([Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.02, 0.1, wide], 0.02, detail === 0 ? 1 : 2),
      {
        at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z],
        turn: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])],
        colour: '#b98a55',
        vary: 0.1,
      },
    );
  }
  for (const side of [-1, 1]) {
    const edge = z + (side * wide) / 2;
    part.add(
      'gloss',
      tube(
        [0, 0.2, 0.4, 0.6, 0.8, 1].map((share): Point => [...at(share, 0.62), edge]),
        0.06,
        detail,
      ),
      { colour: '#c7302c' },
    );
    part.add(
      'gloss',
      tube(
        [0, 0.2, 0.4, 0.6, 0.8, 1].map((share): Point => [...at(share, -0.06), edge]),
        0.09,
        detail,
      ),
      { colour: '#c7302c' },
    );
    for (let post = 0; post <= 8; post += pick(detail, 1, 2, 4)) {
      const [px, py] = at(post / 8);
      bar(part, 'gloss', [px, py - 0.05, edge], [px, py + 0.68, edge], 0.05, '#c7302c', detail);
      if (detail < 2)
        part.add('gold', new SphereGeometry(0.075, 9, 7), {
          at: [px, py + 0.74, edge],
          colour: GOLD,
        });
    }
  }
}
