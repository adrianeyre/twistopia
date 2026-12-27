import { Color, Float32BufferAttribute, RingGeometry, SphereGeometry, Vector3 } from 'three';
import { bar, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, sweep } from '../kit/plants.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { mossy, tufts } from '../kit/wild.ts';

const WATER = 0.17;
/** How far the pond reaches in each direction, which makes it look as if nobody dug it. */
const shore = (angle: number): number =>
  1.14 + 0.07 * Math.sin(angle * 2 + 0.6) + 0.05 * Math.sin(angle * 3 + 2);

/** A round leaf with a slit in it, and an edge that turns up. */
function pad(
  part: Part,
  [x, z]: readonly [number, number],
  radius: number,
  turn: number,
  detail: Detail,
): void {
  part.add(
    'gloss',
    sheet(pick(detail, 26, 14, 8), pick(detail, 4, 3, 1), (u, v) => {
      const angle = 0.13 + u * (Math.PI * 2 - 0.26);
      const out = 1 - v;
      const lip = out > 0.85 ? 0.035 * radius * 3 : 0;
      return [
        Math.sin(angle) * out * radius,
        lip + 0.004 * Math.sin(angle * 14) * out,
        Math.cos(angle) * out * radius,
      ];
    }),
    {
      at: [x, WATER + 0.018, z],
      turn: [0, turn, 0],
      colour: (px, _y, pz) => {
        const [dx, dz] = [px - x, pz - z];
        const out = Math.hypot(dx, dz) / radius;
        if (out > 0.9) return '#a4453f';
        return Math.abs(Math.sin(Math.atan2(dx, dz) * 7)) < 0.2 ? '#8cc46a' : '#4f9a4a';
      },
    },
  );
}

function lotus(
  part: Part,
  [x, y, z]: readonly [number, number, number],
  size: number,
  colours: readonly [string, string],
  detail: Detail,
): void {
  const blades = new Blades();
  const rings = pick(detail, 4, 3, 1);
  for (let ring = 0; ring < rings; ring++) {
    const many = pick(detail, 9, 7, 6);
    const open = 0.92 - ring * 0.23;
    for (let petal = 0; petal < many; petal++) {
      const angle = ((petal + (ring % 2) / 2) / many) * Math.PI * 2;
      const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
      const base = new Vector3(x, y, z).addScaledVector(out, size * 0.12);
      blades.add({
        base,
        tip: base
          .clone()
          .addScaledVector(out, size * open)
          .add(new Vector3(0, size * (0.32 + ring * 0.24), 0)),
        width: size * 0.52,
        facing: out
          .clone()
          .multiplyScalar(-0.5)
          .add(new Vector3(0, 0.85, 0))
          .normalize(),
        colour: new Color(colours[0]).lerp(new Color(colours[1]), ring / Math.max(1, rings - 1)),
        widest: 0.58,
        lift: -size * 0.12,
      });
    }
  }
  part.add('leaf', blades.geometry());
  part.add(
    'matte',
    new SphereGeometry(size * 0.17, pick(detail, 12, 7, 4), pick(detail, 8, 5, 3)),
    { at: [x, y + size * 0.24, z], colour: '#f3c63c' },
  );
}

function frog(detail: Detail): Part {
  const part = new Part();
  const shape = blend(
    0.025,
    egg([0, 0.075, 0], [0.085, 0.066, 0.12]),
    egg([0, 0.115, 0.09], [0.076, 0.048, 0.066]),
    mirrored(egg([0.045, 0.158, 0.095], [0.026, 0.028, 0.026])),
    mirrored(limb([0.07, 0.05, -0.07], [0.14, 0.07, 0.01], 0.038, 0.028)),
    mirrored(limb([0.14, 0.07, 0.01], [0.13, 0.015, -0.07], 0.024, 0.014)),
    mirrored(limb([0.06, 0.06, 0.07], [0.095, 0.01, 0.11], 0.02, 0.014)),
  );
  part.add(
    'gloss',
    sculpt(
      shape,
      [-0.2, -0.02, -0.18],
      [0.2, 0.21, 0.2],
      pick(detail, 0.013, 0.024, 0.05),
      (x, y, z) =>
        y < 0.06 && z > 0.02
          ? '#f0e07a'
          : Math.sin(x * 60) * Math.sin(z * 55) > 0.5 && y > 0.09
            ? '#2f7a34'
            : '#5fc044',
    ),
  );
  if (detail === 2) return part;
  for (const side of [-1, 1])
    part.add('gloss', new SphereGeometry(0.017, 8, 6), {
      at: [side * 0.055, 0.163, 0.108],
      colour: '#171310',
    });
  return part;
}

function pond(detail: Detail): Part {
  const part = new Part();
  const paint = mossy('#a5a18b', '#64843c', 0.38);
  // The bed of the pond shows through the water, darker in the middle.
  const bed = sheet(pick(detail, 40, 20, 10), pick(detail, 4, 3, 1), (u, v) => {
    const angle = u * Math.PI * 2;
    const out = shore(angle) * (1 - v);
    return [Math.sin(angle) * out, 0.1 - 0.075 * Math.sqrt(v), Math.cos(angle) * out];
  });
  // It is lit as if it were flat, or its middle would show as a star.
  const flat = Array.from({ length: bed.getAttribute('position').count }, () => [0, 1, 0]).flat();
  bed.setAttribute('normal', new Float32BufferAttribute(flat, 3));
  part.add('matte', bed, {
    colour: (x, _y, z) =>
      new Color('#2c5a4b').lerp(new Color('#6f8a5c'), Math.min(1, Math.hypot(x, z) / 1.15) ** 3),
  });
  part.add(
    'glass',
    new RingGeometry(0.001, 1.17, pick(detail, 40, 20, 10), pick(detail, 8, 4, 1)),
    {
      at: [0, WATER, 0],
      turn: [-Math.PI / 2, 0, 0],
      colour: '#5fae9c',
    },
  );
  // Stones stand shoulder to shoulder round the edge.
  const stones = pick(detail, 21, 21, 12);
  for (let stone = 0; stone < stones; stone++) {
    const angle = (stone / stones) * Math.PI * 2;
    const out = shore(angle) + 0.09;
    const size = 0.185 + 0.045 * Math.sin(stone * 2.7) + (detail === 2 ? 0.1 : 0);
    const shape = egg([0, 0, 0], [size, size * 0.78, size * 0.86]);
    part.add(
      'matte',
      detail === 0
        ? sculpt(
            (x, y, z) =>
              shape(x, y, z) +
              0.022 * Math.sin(x * 15 + stone) * Math.cos(z * 13 + stone * 2) +
              0.012 * Math.sin(y * 22 + stone),
            [-0.32, -0.26, -0.3],
            [0.32, 0.26, 0.3],
            0.047,
            () => '#ffffff',
          )
        : new SphereGeometry(size, pick(detail, 0, 8, 5), pick(detail, 0, 6, 3)),
      {
        at: [Math.sin(angle) * out, 0.1 + 0.02 * Math.sin(stone * 5), Math.cos(angle) * out],
        turn: [0, angle + stone, 0],
        colour: paint,
        vary: 0.14,
      },
    );
  }
  for (const [x, z, radius, turn] of [
    [-0.38, 0.32, 0.42, 0.4],
    [0.48, 0.42, 0.3, 2.2],
    [0.34, -0.42, 0.37, 4.2],
    [-0.5, -0.48, 0.25, 1.2],
    [0.02, 0.86, 0.17, 3.0],
    [0.86, -0.02, 0.18, 5.2],
  ] as const) {
    pad(part, [x, z], radius, turn, detail);
  }
  lotus(part, [-0.08, WATER + 0.03, -0.1], 0.27, ['#e86a9c', '#fbd3e0'], detail);
  lotus(part, [0.5, WATER + 0.05, 0.42], 0.2, ['#f2eef2', '#fbf3d9'], detail);
  lotus(part, [-0.78, WATER + 0.02, -0.06], 0.17, ['#d9528c', '#f7bcd2'], detail);
  part.join(frog(detail), { at: [-0.4, WATER + 0.03, 0.36], turn: [0, 0.5, 0], size: 1.25 });
  if (detail < 2) {
    // Reeds at the back, with brown heads.
    const blades = new Blades();
    for (let reed = 0; reed < pick(detail, 13, 7, 0); reed++) {
      const x = -0.75 + Math.sin(reed * 2.4) * 0.17;
      const z = -0.72 + Math.cos(reed * 2.4) * 0.15;
      const tall = 0.78 + 0.2 * Math.sin(reed * 1.7);
      const lean = Math.sin(reed * 3.1) * 0.12;
      if (reed % 2 === 0) {
        bar(part, 'leaf', [x, 0.05, z], [x + lean, tall, z], 0.011, '#8a9a4a', 2);
        part.add(
          'matte',
          sweep({
            path: [
              [x + lean * 0.86, tall * 0.84, z],
              [x + lean * 0.93, tall * 0.92, z],
              [x + lean, tall, z],
            ],
            rows: 3,
            sides: 7,
            radius: () => 0.03,
          }),
          { colour: '#6d4526' },
        );
      }
      blades.add({
        base: new Vector3(x + 0.03, 0.05, z),
        tip: new Vector3(x - lean * 2.4, tall * 0.95, z + 0.14),
        width: 0.055,
        facing: new Vector3(0, 0.3, 1).normalize(),
        colour: new Color(reed % 3 ? '#6a9a3e' : '#86b04c'),
        lift: 0.05,
      });
    }
    part.add('leaf', blades.geometry());
  }
  tufts(
    part,
    [
      [1.18, 0.02, 0.72],
      [-1.3, 0.02, 0.42],
      [0.62, 0.02, -1.22],
      [-0.42, 0.02, 1.32],
      [1.32, 0.02, -0.5],
    ],
    detail,
    { tall: 0.34, each: 10 },
  );
  return part;
}

export default {
  build: (detail) => ({ static: pond(detail) }),
  shading: 0.45,
} satisfies ModelSource;
