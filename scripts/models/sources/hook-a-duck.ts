import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, bulb, finial, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { cuddlyDuck } from '../kit/keepsakes.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, egg, ball, limb, sculpt } from '../kit/sculpt.ts';
import { bend, canopy, knob } from '../kit/stands.ts';

/** A round trough of floating ducks under a striped canopy, with prizes in the middle. */

const SIDES = 8;
const [RIM, WATER] = [0.86, 0.76];
const [OUT, IN] = [1.28, 0.62];
type Point = [number, number, number];

/** A plastic duck with a ring on its back. It faces +X, and its middle floats at the origin. */
function floater(detail: Detail): Part {
  const part = new Part();
  const shape = blend(
    0.03,
    egg([0, 0.01, 0], [0.085, 0.05, 0.058]),
    ball([0.055, 0.085, 0], 0.041),
    limb([-0.06, 0.03, 0], [-0.105, 0.062, 0], 0.03, 0.012),
  );
  part.add(
    'gloss',
    sculpt(
      shape,
      [-0.14, -0.06, -0.08],
      [0.12, 0.15, 0.08],
      pick(detail, 0.017, 0.03, 0.07),
      () => '#f9c926',
    ),
  );
  if (detail === 2) return part;
  part.add('gloss', new SphereGeometry(0.016, 8, 5), {
    at: [0.1, 0.078, 0],
    size: [1.5, 0.5, 1.1],
    colour: '#ee7b22',
  });
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.006, 6, 4), {
      at: [0.082, 0.1, side * 0.024],
      colour: '#17120f',
    });
  }
  part.add('metal', new TorusGeometry(0.026, 0.004, 5, pick(detail, 16, 8, 0)), {
    at: [-0.02, 0.092, 0],
    colour: '#d8dcdf',
  });
  return part;
}

function trough(part: Part, detail: Detail): void {
  const sides = pick(detail, 48, 24, 16);
  part.add(
    'matte',
    lathe(
      [
        [1.42, 0],
        [1.42, 0.06],
        [1.39, 0.08],
        [0, 0.08],
      ],
      sides,
    ),
    {
      colour: PAINT.concrete,
    },
  );
  // The outside is made of painted panels, in the colours of the canopy.
  for (let index = 0; index < SIDES * 2; index++) {
    const angle = ((index + 0.5) / (SIDES * 2)) * Math.PI * 2;
    const size = 2 * OUT * Math.tan(Math.PI / (SIDES * 2));
    part.add('gloss', rounded([size + 0.004, RIM - 0.1, 0.06], 0.012, detail === 0 ? 1 : detail), {
      at: [Math.sin(angle) * (OUT - 0.03), RIM / 2 + 0.03, Math.cos(angle) * (OUT - 0.03)],
      turn: [0, angle, 0],
      colour: index % 2 ? PAINT.yellow : '#d2352b',
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.075, pick(detail, 14, 8, 0), pick(detail, 8, 5, 0)), {
      at: [Math.sin(angle) * (OUT + 0.004), 0.5, Math.cos(angle) * (OUT + 0.004)],
      turn: [0, angle, 0],
      size: [1, 1, 0.2],
      colour: index % 2 ? '#d2352b' : PAINT.yellow,
    });
  }
  bend(
    part,
    {
      material: 'gloss',
      colour: PAINT.white,
      radius: [OUT + 0.06, OUT + 0.06],
      from: RIM - 0.05,
      to: RIM + 0.02,
      thick: 0.18,
    },
    detail,
  );
  bend(
    part,
    {
      material: 'gloss',
      colour: '#2f7fb8',
      radius: [IN, IN],
      from: 0.3,
      to: RIM + 0.02,
      thick: 0.05,
    },
    detail,
  );
  // Water with ripples that run round, as if the ducks were being pushed along.
  part.add(
    'glass',
    sheet(pick(detail, 64, 28, 14), pick(detail, 6, 3, 1), (u, v) => {
      const angle = u * Math.PI * 2;
      const out = OUT - 0.1 - v * (OUT - IN - 0.12);
      const wave = detail === 2 ? 0 : Math.sin(angle * 11 + v * 5) * 0.007;
      return [Math.sin(angle) * out, WATER + wave, Math.cos(angle) * out];
    }),
    { colour: '#4aa8d8' },
  );
  const ducks = pick(detail, 13, 13, 9);
  const duck = floater(detail);
  for (let index = 0; index < ducks; index++) {
    const angle = (index / ducks) * Math.PI * 2;
    const out = index % 2 ? 0.82 : 1.03;
    part.join(duck, {
      at: [Math.sin(angle) * out, WATER + 0.03, Math.cos(angle) * out],
      turn: [0, angle + 0.25 * Math.sin(index * 3), 0],
    });
  }
}

function prizes(part: Part, detail: Detail): void {
  // A stepped stand in the middle holds up the canopy, and the prizes sit all round it.
  part.add(
    'gloss',
    lathe(
      [
        [0.56, 0.3],
        [0.56, 1.02],
        [0.34, 1.02],
        [0.34, 1.42],
        [0.14, 1.42],
        [0.1, 1.5],
        [0.08, 3.1],
      ],
      pick(detail, 32, 16, 8),
    ),
    { colour: PAINT.cream },
  );
  for (const [radius, y] of [
    [0.57, 1.0],
    [0.35, 1.4],
  ] as const) {
    part.add(
      'gold',
      new TorusGeometry(radius, 0.018, pick(detail, 6, 4, 3), pick(detail, 36, 18, 8)),
      {
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.gold,
      },
    );
  }
  const plush = cuddlyDuck(detail === 0 ? 1 : 2);
  if (detail === 2) return;
  for (const [count, out, y, size] of [
    [7, 0.45, 1.02, 1.25],
    [4, 0.24, 1.42, 1.25],
  ] as const) {
    for (let index = 0; index < count; index++) {
      const angle = ((index + y) / count) * Math.PI * 2;
      part.join(plush, {
        at: [Math.sin(angle) * out, y + 0.11 * size, Math.cos(angle) * out],
        turn: [0, angle + Math.PI, 0],
        size,
      });
    }
  }
}

function rods(part: Part, detail: Detail): void {
  if (detail === 2) return;
  // Rods with a hook, resting on the rim for the next Player.
  for (const angle of [1.1, 2.75, 5.0]) {
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    const foot: Point = [s * 1.4 + c * 0.2, 0.1, c * 1.4 - s * 0.2];
    const tip: Point = [s * 1.33 - c * 0.25, 1.75, c * 1.33 + s * 0.25];
    bar(part, 'wood', foot, tip, 0.014, '#c99a5b', detail);
    part.add('metal', new TorusGeometry(0.035, 0.006, 5, 10, Math.PI * 1.5), {
      at: [tip[0], tip[1] + 0.03, tip[2]],
      turn: [0, angle, 0.6],
      colour: '#d8dcdf',
    });
  }
}

function stall(detail: Detail): Part {
  const part = new Part();
  trough(part, detail);
  prizes(part, detail);
  rods(part, detail);
  const eave = 2.62;
  // Twisted poles hold the edge of the canopy.
  for (let index = 0; index < SIDES / 2; index++) {
    const angle = ((index + 0.5) / (SIDES / 2)) * Math.PI * 2;
    const [x, z] = [Math.sin(angle) * (OUT + 0.02), Math.cos(angle) * (OUT + 0.02)];
    bar(part, 'gloss', [x, 0.08, z], [x, eave + 0.05, z], 0.036, PAINT.white, detail);
    if (detail < 2) {
      part.add(
        'gloss',
        tube(
          Array.from({ length: 22 }, (_, step): Point => {
            const turn = step * 0.75;
            return [
              x + Math.sin(turn) * 0.034,
              RIM + 0.05 + step * 0.081,
              z + Math.cos(turn) * 0.034,
            ];
          }),
          0.012,
          2,
        ),
        { colour: '#d2352b' },
      );
      knob(part, [x, eave + 0.08, z], 0.06, detail);
    }
  }
  canopy(
    part,
    {
      at: [0, eave, 0],
      radius: 1.44,
      rise: 0.95,
      colours: ['#d2352b', PAINT.yellow],
      panels: SIDES * 2,
      hem: 0.3,
      curve: 1.5,
    },
    detail,
  );
  finial(part, [0, eave + 0.88, 0], 0.24, detail);
  // The largest duck in the park sits on top.
  part.join(cuddlyDuck(detail), { at: [0, eave + 1.52, 0], turn: [0, Math.PI, 0], size: 3.4 });
  for (let index = 0; index < SIDES * 2; index++) {
    const angle = (index / (SIDES * 2)) * Math.PI * 2;
    bulb(part, [Math.sin(angle) * 1.47, eave + 0.02, Math.cos(angle) * 1.47], 0.038, detail);
  }
  part.add('gold', new CylinderGeometry(0.1, 0.14, 0.1, pick(detail, 16, 8, 6)), {
    at: [0, 3.08, 0],
    colour: PAINT.gold,
  });
  return part;
}

export default {
  build: (detail) => ({ static: stall(detail) }),
  shading: 0.45,
} satisfies ModelSource;
