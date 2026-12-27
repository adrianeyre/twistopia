import { Color, SphereGeometry, Vector3 } from 'three';
import { PAINT, lathe, rounded, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, choose, spread } from '../kit/plants.ts';

const [LOW, HIGH, TURNS] = [0.78, 2.24, 3.4];
const GREENS = ['#4a8a3c', '#589a44', '#3f7c37'];

/** The clipped surface. `along` counts turns of the spiral, `across` goes from groove to groove. */
function spiral(along: number, across: number): Vector3 {
  const share = Math.min(1, Math.max(0, (along + across) / TURNS));
  const cone = 0.5 * (1 - share) ** 0.8;
  const swell = Math.sin(Math.PI * Math.min(1, across)) ** 0.55;
  const radius = cone * (0.5 + 0.5 * swell);
  const angle = along * Math.PI * 2;
  return new Vector3(
    Math.sin(angle) * radius,
    LOW + (HIGH - LOW) * share,
    Math.cos(angle) * radius,
  );
}

function tub(part: Part, detail: Detail): void {
  const near = detail === 2 ? 2 : 1;
  part.add('gloss', rounded([0.78, 0.46, 0.78], 0.02, near), {
    at: [0, 0.31, 0],
    colour: PAINT.teal,
  });
  part.add(
    'matte',
    lathe(
      [
        [0.36, 0],
        [0, 0.03],
      ],
      pick(detail, 12, 8, 4),
    ),
    {
      at: [0, 0.55, 0],
      turn: [0, Math.PI / 4, 0],
      colour: '#6b4d35',
    },
  );
  if (detail === 2) {
    for (const x of [-0.4, 0.4]) {
      for (const z of [-0.4, 0.4]) {
        part.box('gloss', [0.1, 0.62, 0.1], { at: [x, 0.31, z], colour: PAINT.white });
      }
    }
    return;
  }
  for (const side of [-1, 1]) {
    // Rails along the top and bottom, on all four faces.
    for (const [y, tall] of [
      [0.545, 0.07],
      [0.115, 0.07],
    ] as const) {
      part.add('gloss', rounded([0.8, tall, 0.07], 0.015, near), {
        at: [0, y, side * 0.385],
        colour: PAINT.white,
      });
      part.add('gloss', rounded([0.07, tall, 0.8], 0.015, near), {
        at: [side * 0.385, y, 0],
        colour: PAINT.white,
      });
    }
    for (const other of [-1, 1]) {
      part.add('gloss', rounded([0.1, 0.6, 0.1], 0.018, near), {
        at: [side * 0.4, 0.3, other * 0.4],
        colour: PAINT.white,
      });
      part.add('gold', new SphereGeometry(0.055, pick(detail, 12, 6, 0), pick(detail, 8, 4, 0)), {
        at: [side * 0.4, 0.64, other * 0.4],
        colour: PAINT.gold,
      });
    }
  }
  // A gold diamond on each face.
  for (let face = 0; face < 4; face++) {
    const angle = (face * Math.PI) / 2;
    for (const [size, out, colour] of [
      [0.19, 0.392, PAINT.gold],
      [0.13, 0.402, PAINT.teal],
    ] as const) {
      part.box(colour === PAINT.gold ? 'gold' : 'gloss', [size, size, 0.02], {
        at: [Math.sin(angle) * out, 0.33, Math.cos(angle) * out],
        turn: [0, angle, Math.PI / 4],
        colour,
      });
    }
  }
}

function topiary(detail: Detail): Part {
  const part = new Part();
  tub(part, detail);
  part.add(
    'wood',
    lathe(
      [
        [0.075, 0.5],
        [0.05, 0.62],
        [0.05, 0.9],
      ],
      pick(detail, 10, 6, 4),
    ),
    { colour: '#6d5138' },
  );
  const perTurn = pick(detail, 20, 12, 7);
  const rows = Math.round((TURNS + 1) * perTurn);
  part.add(
    'leaf',
    sheet(rows, pick(detail, 9, 5, 2), (u, v) => {
      const point = spiral(-1 + u * (TURNS + 1), v);
      return [point.x, point.y, point.z];
    }),
    {
      colour: (x, y, z) => {
        const share = (y - LOW) / (HIGH - LOW);
        const full = Math.hypot(x, z) / (0.5 * Math.max(0.05, 1 - share) ** 0.8);
        return new Color('#2c5d2c').lerp(
          new Color(detail === 2 ? '#5c9c47' : '#4c8a3d'),
          Math.min(1, Math.max(0, full * 2 - 1)),
        );
      },
    },
  );
  part.add(
    'leaf',
    lathe(
      [
        [0, LOW - 0.02],
        [0.3, LOW - 0.01],
        [0.5, LOW + 0.01],
      ],
      pick(detail, 20, 12, 7),
    ),
    { colour: '#2c5d2c' },
  );
  if (detail === 2) return part;
  // Small leaves stand just proud of the clipped shape.
  const blades = new Blades();
  const middle = new Vector3();
  for (let index = 0; index < pick(detail, 700, 170, 0); index++) {
    // Evenly spread, with more round the wide turns at the bottom.
    const along = (TURNS + 0.55) * (1 - Math.sqrt(1 - ((index * 0.754878) % 1))) - 0.6;
    const across = 0.1 + ((index * 0.569841) % 1) * 0.8;
    const base = spiral(along, across);
    middle.set(0, base.y - (across - 0.45) * 0.5, 0);
    const out = base.clone().sub(middle).normalize();
    const length = pick(detail, 0.056, 0.085, 0) * spread(0.7, 1.2);
    const lean = new Vector3(spread(-1, 1), spread(-0.6, 1), spread(-1, 1));
    blades.add({
      base: base.clone().addScaledVector(out, -0.008),
      tip: base.clone().add(lean.addScaledVector(out, 0.55).normalize().multiplyScalar(length)),
      width: length * 0.6,
      facing: out,
      colour: new Color(choose(GREENS)).multiplyScalar(0.85 + across * 0.3),
    });
  }
  part.add('leaf', blades.geometry());
  return part;
}

export default {
  build: (detail) => ({ static: topiary(detail) }),
  shading: 0.5,
} satisfies ModelSource;
