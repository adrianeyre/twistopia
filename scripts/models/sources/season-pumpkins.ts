import { SphereGeometry } from 'three';
import { sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** Three carved pumpkins with candles in them, for Halloween. The faces look towards +Z. */

type Point = [number, number, number];
const RIBS = 11;

/** Where the skin is, for an angle round and a share of the way up. */
const skin = (angle: number, up: number, size: number, out = 1): Point => {
  const lat = (up - 0.5) * Math.PI;
  const rib = 1 - 0.075 * Math.abs(Math.sin((angle * RIBS) / 2)) ** 0.6 * Math.cos(lat);
  // The top and the bottom are pushed in.
  const dip = 1 - 0.34 * Math.abs(Math.sin(lat)) ** 7;
  const wide = Math.cos(lat) * size * rib * out;
  return [
    Math.sin(angle) * wide,
    size * 0.78 + Math.sin(lat) * size * 0.78 * dip * out,
    Math.cos(angle) * wide,
  ];
};

/** A patch of glowing skin, from corners measured in radians round and shares of the height. */
function hole(part: Part, corners: readonly (readonly [number, number])[], size: number): void {
  const [a, b, c, d] = corners as [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ];
  const mix = (from: number, to: number, share: number) => from + (to - from) * share;
  part.add(
    'glow',
    sheet(4, 4, (u, v) =>
      skin(
        mix(mix(a[0], b[0], u), mix(d[0], c[0], u), v),
        mix(mix(a[1], b[1], u), mix(d[1], c[1], u), v),
        size,
        1.012,
      ),
    ),
    { colour: (_x, y) => (y < size * 0.75 ? '#ffc04a' : '#ff9a2e') },
  );
}

function pumpkin(size: number, colour: string, dark: string, detail: Detail, grin: number): Part {
  const part = new Part();
  part.add(
    'gloss',
    sheet(pick(detail, 66, 33, 11), pick(detail, 18, 9, 5), (u, v) =>
      skin(u * Math.PI * 2, v, size),
    ),
    {
      colour: (x, _y, z) =>
        Math.abs(Math.sin((Math.atan2(x, z) * RIBS) / 2)) > 0.86 ? dark : colour,
    },
  );
  part.add(
    'wood',
    tube(
      [
        [0, size * 1.32, 0],
        [0.01, size * 1.58, 0],
        [size * 0.16, size * 1.76, size * 0.06],
      ],
      size * 0.09,
      detail,
    ),
    { colour: '#6f7a3a' },
  );
  // Eyes like triangles, a small nose, and a grin with teeth.
  for (const side of [-1, 1]) {
    hole(
      part,
      [
        [side * 0.62, 0.56],
        [side * 0.2, 0.56],
        [side * 0.36, 0.74],
        [side * 0.42, 0.74],
      ],
      size,
    );
  }
  hole(
    part,
    [
      [-0.09, 0.47],
      [0.09, 0.47],
      [0.01, 0.55],
      [-0.01, 0.55],
    ],
    size,
  );
  const teeth = pick(detail, 6, 6, 3);
  for (let index = 0; index < teeth; index++) {
    const [from, to] = [index, index + 1].map((edge) => (edge / teeth - 0.5) * 1.7) as [
      number,
      number,
    ];
    const lift = (angle: number) => 0.27 + angle ** 2 * grin;
    const isTooth = index % 2 === 1;
    hole(
      part,
      [
        [from, lift(from) + (isTooth ? 0.055 : 0)],
        [to, lift(to) + (isTooth ? 0.055 : 0)],
        [to, lift(to) + 0.12],
        [from, lift(from) + 0.12],
      ],
      size,
    );
  }
  return part;
}

function pile(detail: Detail): Part {
  const part = new Part();
  part.join(pumpkin(0.46, '#ea7a1c', '#c85f12', detail, 0.16), { at: [0, 0, 0] });
  part.join(pumpkin(0.31, '#f0912c', '#cf6d18', detail, 0.1), {
    at: [0.62, 0, 0.24],
    turn: [0, 0.35, 0],
  });
  part.join(pumpkin(0.24, '#e8e0c8', '#cfc4a4', detail, 0.2), {
    at: [-0.52, 0, 0.32],
    turn: [0, -0.4, 0.05],
  });
  if (detail === 2) return part;
  // A few fallen leaves round them.
  for (let index = 0; index < pick(detail, 16, 8, 0); index++) {
    const angle = index * 2.4;
    const out = 0.66 + ((index * 5) % 7) * 0.05;
    part.add('leaf', new SphereGeometry(0.085, 6, 3), {
      at: [Math.sin(angle) * out, 0.03, Math.cos(angle) * out * 0.85 + 0.12],
      size: [1, 0.12, 0.62],
      turn: [0.1, angle * 3, 0.12],
      colour: ['#b5521c', '#d18a24', '#8c3f1c'][index % 3] as string,
    });
  }
  return part;
}

export default {
  build: (detail) => ({ static: pile(detail) }),
  shading: 0.45,
} satisfies ModelSource;
