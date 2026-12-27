import { CylinderGeometry } from 'three';
import { PAINT, bar, finial, sheet, tube } from '../kit/fairground.ts';
import { polygon } from '../kit/buildings.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { plaque } from '../kit/round.ts';
import { TURN } from '../kit/shows.ts';
import type { Point } from '../kit/shows.ts';
import { IRON, masonry } from '../kit/zones.ts';

const [TOP, LONG, HALF] = [4.72, 2.9, 0.56];
const [RED, BLUE, GOLD] = ['#b3242a', '#23539c', '#f0c14b'];

/** Where the cloth hangs. It bellies out a little, and moves in slow folds. */
const hang = (x: number, y: number): number => {
  const down = (TOP - y) / LONG;
  return 0.12 + Math.sin(down * 2.6) * 0.1 + Math.sin(x * 7 + down * 5) * 0.028 * down;
};

/** One banner, which hangs in front of the pole and ends in two points. */
function banner(part: Part, detail: Detail): void {
  const [across, down] = [pick(detail, 12, 6, 2), pick(detail, 24, 12, 4)];
  const at =
    (from: number, to: number, out: number) =>
    (u: number, v: number): Point => {
      const x = from + (to - from) * u;
      // The foot is cut like a swallow's tail.
      const foot = LONG - 0.42 * (1 - Math.abs(x) / HALF);
      const y = TOP - v * foot;
      return [x, y, hang(x, y) + out];
    };
  // Quartered in red and blue. Each quarter is a sheet of its own, so its edges are sharp.
  for (const side of [-1, 1]) {
    const [from, to] = side < 0 ? [-HALF, 0] : [0, HALF];
    for (const [low, high] of [
      [0, 0.45],
      [0.45, 1],
    ] as const) {
      const quarter = (out: number) => {
        const whole = at(from, to, out);
        return (u: number, v: number) => whole(u, low + (high - low) * v);
      };
      const colour = (low === 0) === side < 0 ? RED : BLUE;
      const size = [across / 2, Math.round(down * (high - low))] as const;
      part.add('cloth', sheet(...size, quarter(0), true), { colour });
    }
    // A gold hem down each side.
    const edge = side * (HALF - 0.035);
    for (const [out, flip] of [
      [0.012, true],
      [-0.012, false],
    ] as const)
      part.add('cloth', sheet(1, down, at(edge - 0.035, edge + 0.035, out), flip), {
        colour: GOLD,
      });
  }
  if (detail === 2) return;
  for (const [out, flip] of [
    [0.012, true],
    [-0.012, false],
  ] as const) {
    const whole = at(-HALF, HALF, out);
    part.add(
      'cloth',
      sheet(pick(detail, 16, 8, 2), 1, (u, v) => whole(u, 0.972 + v * 0.032), flip),
      { colour: GOLD },
    );
  }
  // A tower in gold, in the middle.
  const tower = polygon([
    [-0.27, -0.42],
    [-0.08, -0.42],
    [-0.08, -0.22],
    [0, -0.13],
    [0.08, -0.22],
    [0.08, -0.42],
    [0.27, -0.42],
    [0.27, -0.32],
    [0.2, -0.27],
    [0.2, 0.12],
    [0.29, 0.2],
    [0.29, 0.42],
    [0.17, 0.42],
    [0.17, 0.3],
    [0.06, 0.3],
    [0.06, 0.42],
    [-0.06, 0.42],
    [-0.06, 0.3],
    [-0.17, 0.3],
    [-0.17, 0.42],
    [-0.29, 0.42],
    [-0.29, 0.2],
    [-0.2, 0.12],
    [-0.2, -0.27],
    [-0.27, -0.32],
  ]);
  const y = TOP - LONG * 0.42;
  part.add('gold', plaque(tower, 0.05, detail), {
    at: [0, y, hang(0, y) + 0.02],
    turn: [-0.03, 0, 0],
    colour: PAINT.gold,
  });
}

function pole(detail: Detail): Part {
  const part = new Part();
  masonry(
    part,
    { radius: (y) => 0.5 - y * 0.18, from: 0, to: 0.46, rows: 2, stones: 10, thick: 0.18 },
    detail,
  );
  part.add('matte', new CylinderGeometry(0.42, 0.45, 0.08, pick(detail, 28, 14, 8)), {
    at: [0, 0.48, 0],
    colour: '#c2b9a5',
  });
  const thick = (y: number) => 0.075 - ((y - 0.475) / 4.75) * 0.02;
  part.add(
    'gloss',
    new CylinderGeometry(thick(5.225), thick(0.475), 4.75, pick(detail, 20, 12, 6)),
    {
      at: [0, 2.85, 0],
      colour: '#f2ead6',
    },
  );
  // A red ribbon is painted round it from the foot to the top.
  if (detail < 2)
    part.add(
      'gloss',
      sheet(
        pick(detail, 3, 2, 1),
        pick(detail, 90, 45, 1),
        (u, v): Point => {
          const y = 0.5 + v * 4.35 + u * 0.32;
          const out = thick(y) + pick(detail, 0.003, 0.01, 0);
          return [Math.sin(v * 7 * TURN) * out, y, Math.cos(v * 7 * TURN) * out];
        },
        true,
      ),
      { colour: RED },
    );
  finial(part, [0, 5.2, 0], 0.4, detail);
  const wide = HALF + 0.14;
  bar(part, 'wood', [-wide, TOP + 0.03, 0.12], [wide, TOP + 0.03, 0.12], 0.036, '#6f4826', detail);
  bar(part, 'metal', [0, TOP + 0.03, 0], [0, TOP + 0.03, 0.12], 0.05, IRON, detail);
  for (const side of [-1, 1]) {
    if (detail < 2) finialTip(part, side * wide, detail);
    bar(
      part,
      'cloth',
      [side * wide * 0.92, TOP + 0.05, 0.12],
      [0, 5.1, 0.03],
      0.012,
      '#d9c08a',
      detail,
    );
  }
  banner(part, detail);
  if (detail === 2) return part;
  // Tassels at the two points, on a cord that hangs from the bar.
  for (const side of [-1, 1]) {
    const x = side * (wide - 0.04);
    const cord: Point[] = [
      [x, TOP + 0.03, 0.12],
      [x + side * 0.02, TOP - 0.3, 0.14],
      [x, TOP - 0.55, 0.13],
    ];
    part.add('cloth', tube(cord, 0.012, detail), { colour: GOLD });
    part.add('cloth', new CylinderGeometry(0.018, 0.045, 0.17, pick(detail, 12, 7, 4)), {
      at: [x, TOP - 0.63, 0.13],
      colour: GOLD,
    });
  }
  return part;
}

/** A gilded knob on the end of the crossbar. */
function finialTip(part: Part, x: number, detail: Detail): void {
  const knob = new Part();
  finial(knob, [0, 0, 0], 0.15, detail);
  part.join(knob, { at: [x, TOP + 0.03, 0.12], turn: [0, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2] });
}

export default {
  build: (detail) => ({ static: pole(detail) }),
  shading: 0.4,
} satisfies ModelSource;
