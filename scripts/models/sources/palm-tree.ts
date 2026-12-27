import { BufferGeometry, Color, SphereGeometry, Vector3 } from 'three';
import { sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, choose, spread, sweep } from '../kit/plants.ts';

type Point = [number, number, number];

const TOP = new Vector3(0.04, 5.35, 0);
const TRUNK: readonly Point[] = [
  [-0.36, -0.05, 0],
  [-0.24, 0.7, 0],
  [0.06, 2.2, 0.02],
  [0.14, 3.8, 0],
  [TOP.x, TOP.y, TOP.z],
];
const RINGS = 24;
const GREENS = ['#4f9440', '#5ba145', '#468a3e', '#6bab4c'];

interface Frond {
  readonly angle: number;
  readonly out: number;
  readonly rise: number;
  readonly fall: number;
}

/** Three layers: young fronds that stand up, full ones that arch over, and old ones that hang. */
function fronds(detail: Detail): Frond[] {
  const layers = [
    { count: pick(detail, 5, 4, 4), out: 1.12, rise: 2.0, fall: 1.75 },
    { count: pick(detail, 8, 7, 6), out: 1.46, rise: 1.3, fall: 1.9 },
    { count: pick(detail, 6, 4, 0), out: 1.2, rise: 0.3, fall: 1.55 },
  ];
  return layers.flatMap(({ count, ...shape }, layer) =>
    Array.from({ length: count }, (_, index) => ({
      angle: layer * 0.45 + ((index + spread(-0.12, 0.12)) / count) * Math.PI * 2,
      out: shape.out * spread(0.93, 1.05),
      rise: shape.rise * spread(0.9, 1.1),
      fall: shape.fall,
    })),
  );
}

function spine({ angle, out, rise, fall }: Frond, s: number): Vector3 {
  const reach = out * s * (1.12 - 0.12 * s) + 0.05;
  return new Vector3(
    TOP.x + Math.sin(angle) * reach,
    TOP.y + rise * s - fall * s * s,
    TOP.z + Math.cos(angle) * reach,
  );
}

/** From far away a frond is one folded ribbon, seen from both sides. */
function ribbon(frond: Frond, flip: boolean): BufferGeometry {
  const side = new Vector3(Math.cos(frond.angle), 0, -Math.sin(frond.angle));
  return sheet(
    2,
    3,
    (u, v) => {
      const wide = 0.36 * Math.sin(Math.PI * (0.12 + v * 0.84));
      const point = spine(frond, v * 1.08).addScaledVector(side, (u * 2 - 1) * wide);
      return [point.x, point.y - Math.abs(u * 2 - 1) * wide * 0.6, point.z];
    },
    flip,
  );
}

function tree(detail: Detail): Part {
  const part = new Part();
  part.add(
    'wood',
    sweep({
      path: TRUNK,
      rows: detail === 0 ? RINGS * 3 : pick(detail, 0, 20, 4),
      sides: pick(detail, 14, 8, 4),
      radius: (along, side, row) => {
        const base = 0.125 + 0.075 * (1 - along) + 0.12 * Math.max(0, 1 - along * 9) ** 2;
        // Each ring is the scar of an old frond: it widens as it rises, then steps in.
        const step =
          detail === 0 ? [0, 0.012, 0.03][row % 3] : detail === 1 ? (row % 2) * 0.022 : 0;
        return base + (step ?? 0) + (detail === 0 ? 0.004 * (side % 2) : 0);
      },
    }),
    {
      colour: (_, y) => (detail === 0 && Math.floor(y * 9.3) % 2 ? '#8d7355' : '#a1876a'),
    },
  );

  if (detail === 2) {
    for (const frond of fronds(detail)) {
      for (const flip of [false, true]) {
        part.add('leaf', ribbon(frond, flip), { colour: flip ? '#4a8a3c' : '#6cb350', vary: 0.08 });
      }
    }
    return part;
  }

  // The crown shaft, with coconuts tucked beneath the fronds.
  part.add('wood', new SphereGeometry(0.2, pick(detail, 14, 8, 0), pick(detail, 10, 6, 0)), {
    at: [TOP.x, TOP.y - 0.02, TOP.z],
    size: [1, 1.3, 1],
    colour: '#7c6a3f',
  });
  for (let index = 0; index < 6; index++) {
    const angle = index * 1.07 + 0.3;
    const out = index % 2 ? 0.22 : 0.25;
    part.add('wood', new SphereGeometry(0.115, pick(detail, 12, 7, 0), pick(detail, 9, 5, 0)), {
      at: [
        TOP.x + Math.sin(angle) * out,
        TOP.y - (index % 2 ? 0.34 : 0.2),
        TOP.z + Math.cos(angle) * out,
      ],
      size: [1, 1.14, 1],
      colour: index % 3 === 0 ? '#8a9a45' : '#6d4527',
      vary: 0.12,
    });
  }

  const blades = new Blades();
  const pairs = pick(detail, 24, 10, 0);
  for (const frond of fronds(detail)) {
    part.add(
      'leaf',
      sweep({
        path: [0, 0.25, 0.5, 0.75, 1].map((s) => spine(frond, s).toArray()),
        rows: pick(detail, 9, 5, 0),
        sides: pick(detail, 5, 3, 0),
        radius: (along) => 0.032 * (1 - along) + 0.006,
      }),
      { colour: '#8fae52' },
    );
    const side = new Vector3(Math.cos(frond.angle), 0, -Math.sin(frond.angle));
    const old = frond.rise < 0.5;
    for (let index = 0; index < pairs; index++) {
      const s = 0.13 + (index / (pairs - 1)) * 0.87;
      const base = spine(frond, s);
      const onward = spine(frond, s + 0.02)
        .sub(base)
        .normalize();
      const up = new Vector3().crossVectors(onward, side).normalize();
      if (up.y < 0) up.negate();
      const length = 0.56 * Math.sin(Math.PI * (0.2 + s * 0.68)) + 0.06;
      for (const hand of [-1, 1]) {
        const tip = base
          .clone()
          .addScaledVector(side, hand * length * (0.86 - s * 0.45))
          .addScaledVector(onward, length * (0.38 + s * 0.42));
        tip.y -= length * spread(0.42, 0.62);
        blades.add({
          base,
          tip,
          width: pick(detail, 0.075, 0.17, 0),
          facing: up
            .clone()
            .addScaledVector(side, hand * 0.45)
            .normalize(),
          colour: new Color(choose(GREENS))
            .lerp(new Color('#a9a24b'), old ? 0.25 : 0)
            .multiplyScalar(0.8 + s * 0.28 + spread(-0.07, 0.07)),
          widest: 0.42,
          lift: length * 0.13,
        });
      }
    }
  }
  part.add('leaf', blades.geometry());
  return part;
}

export default {
  build: (detail) => ({ static: tree(detail) }),
  shading: 0.35,
} satisfies ModelSource;
