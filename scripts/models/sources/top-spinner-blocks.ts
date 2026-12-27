import { ConeGeometry, CylinderGeometry, TorusGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, bulb, flag, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { TOY, letterBlock, plainBlock, toyTop } from '../kit/toys.ts';

/** A castle of toy blocks. The train goes through its gate, under a top that never stops. */
const { red: RED, blue: BLUE, yellow: YELLOW, green: GREEN, cream: CREAM, wood: WOOD } = TOY;
/** Middles of the towers, and the height of the gate. The rails are at a height of 1.93. */
const [ACROSS, ALONG] = [3.35, 3.2];
const SIDE = 2.05;
const GATE = 6.15;

function tower(
  part: Part,
  x: number,
  z: number,
  letters: string,
  colours: readonly string[],
  detail: Detail,
): void {
  for (let floor = 0; floor < 3; floor++) {
    letterBlock(
      part,
      letters.slice(floor) + letters.slice(0, floor),
      [colours[floor % colours.length] as string, colours[(floor + 1) % colours.length] as string],
      {
        at: [x, 0.08 + floor * SIDE, z],
        turn: [0, 0.07 * Math.sin(floor * 2.3 + x + z), 0],
        size: SIDE,
      },
      detail,
    );
  }
}

/** A pointed roof on a drum, with a flag. */
function turret(
  part: Part,
  [x, y, z]: Point,
  [drum, roof]: readonly [string, string],
  detail: Detail,
): void {
  const sides = pick(detail, 36, 18, 9);
  part.add('gloss', new CylinderGeometry(0.88, 0.88, 1.25, sides), {
    at: [x, y + 0.625, z],
    colour: drum,
  });
  part.add('gloss', new CylinderGeometry(0.9, 0.9, 0.22, sides), {
    at: [x, y + 0.9, z],
    colour: CREAM,
  });
  part.add('gloss', new ConeGeometry(1.18, 1.75, sides), { at: [x, y + 2.12, z], colour: roof });
  if (detail < 2) flag(part, [x, y + 2.9, z], 1.0, drum, detail);
}

/** An arched block, as in every box of bricks. */
function bridge(part: Part, z: number, colour: string, detail: Detail): void {
  const steps = pick(detail, 24, 12, 6);
  const [half, reach] = [4.35, 2.15];
  const outline: Flat[] = [
    [-half, 0],
    [-half, 1.75],
    [half, 1.75],
    [half, 0],
    ...Array.from({ length: steps + 1 }, (_, index): Flat => {
      const angle = (index / steps) * Math.PI;
      return [Math.cos(angle) * reach, Math.sin(angle) * 1.0];
    }),
  ];
  part.add('gloss', cutout(polygon(outline), 1.7, detail), {
    at: [0, GATE + 0.1, z - 0.85],
    colour,
  });
  if (detail === 2) return;
  // Bulbs follow the arch on both sides.
  for (const face of [-1, 1]) {
    for (let light = 0; light <= 10; light++) {
      const angle = (light / 10) * Math.PI;
      bulb(
        part,
        [Math.cos(angle) * (reach + 0.24), GATE + 0.18 + Math.sin(angle) * 1.24, z + face * 0.87],
        0.085,
        detail,
      );
    }
  }
}

function drum(part: Part, [x, y, z]: Point, detail: Detail): void {
  const sides = pick(detail, 40, 20, 10);
  part.add('gloss', new CylinderGeometry(0.92, 0.92, 1.15, sides), {
    at: [x, y + 0.6, z],
    colour: RED,
  });
  part.add('cloth', new CylinderGeometry(0.88, 0.88, 0.06, sides), {
    at: [x, y + 1.2, z],
    colour: CREAM,
  });
  for (const high of [0.1, 1.12]) {
    part.add('gloss', new CylinderGeometry(0.98, 0.98, 0.18, sides), {
      at: [x, y + high, z],
      colour: YELLOW,
    });
  }
  if (detail === 2) return;
  const zigzag = Array.from({ length: 33 }, (_, index): Point => {
    const angle = (index / 32) * Math.PI * 2;
    return [x + Math.sin(angle) * 0.95, y + (index % 2 ? 1.02 : 0.2), z + Math.cos(angle) * 0.95];
  });
  zigzag.slice(1).forEach((end, index) => {
    bar(part, 'cloth', zigzag[index] as Point, end, 0.025, CREAM, 2);
  });
  for (const [turn, dx] of [
    [0.5, -0.2],
    [-0.4, 0.25],
  ] as const) {
    const from: Point = [x + dx - Math.sin(turn) * 0.8, y + 1.3, z - 0.55];
    const to: Point = [x + dx + Math.sin(turn) * 0.8, y + 1.36, z + 0.7];
    bar(part, 'wood', from, to, 0.05, WOOD, detail);
    part.add('gloss', blob(detail, 14), { at: from, size: 0.12, colour: BLUE });
  }
}

function build(detail: Detail): Part {
  const part = new Part();
  // It is all built on a play mat with a bright edge.
  part.box('cloth', [11.7, 0.07, 11.7], { at: [0, 0.035, 0], colour: BLUE }, 3);
  part.box('cloth', [11.0, 0.05, 11.0], { at: [0, 0.06, 0], colour: '#a8d8a0' }, 3);
  tower(part, -ACROSS, ALONG, 'ACDE', [RED, YELLOW, BLUE], detail);
  tower(part, ACROSS, ALONG, 'FGHI', [BLUE, GREEN, RED], detail);
  tower(part, -ACROSS, -ALONG, 'KLMN', [GREEN, RED, YELLOW], detail);
  tower(part, ACROSS, -ALONG, 'OPRS', [YELLOW, BLUE, GREEN], detail);
  bridge(part, ALONG, YELLOW, detail);
  bridge(part, -ALONG, RED, detail);
  // Planks lie from arch to arch, and carry the top.
  const floor = GATE + 1.85;
  for (const [x, colour] of [
    [-1.65, GREEN],
    [0, CREAM],
    [1.65, BLUE],
  ] as const) {
    plainBlock(part, [1.58, 0.42, 8.3], [x, floor + 0.21, 0], colour, detail);
  }
  toyTop(
    part,
    [RED, BLUE, YELLOW],
    { at: [0, floor + 0.42, 0], turn: [0.1, 0, -0.14], size: 5.1 },
    detail,
  );
  // Rings on the planks show how fast it is turning.
  for (const [radius, colour] of [
    [0.75, WOOD],
    [1.3, YELLOW],
  ] as const) {
    part.add('gloss', new TorusGeometry(radius, 0.045, 6, pick(detail, 44, 22, 10)), {
      at: [0, floor + 0.44, 0],
      turn: [Math.PI / 2, 0, 0],
      colour,
    });
  }
  for (const [x, z, drumColour, roofColour] of [
    [-ACROSS, ALONG, BLUE, RED],
    [ACROSS, ALONG, RED, GREEN],
    [-ACROSS, -ALONG, YELLOW, BLUE],
    [ACROSS, -ALONG, GREEN, YELLOW],
  ] as const) {
    turret(part, [x, floor, z], [drumColour, roofColour], detail);
  }
  // The rest of the box has been tipped out round the castle.
  drum(part, [-4.6, 0.08, 0.2], detail);
  part.add('gloss', blob(detail, 30), { at: [4.5, 1.12, 0.1], size: 1.05, colour: YELLOW });
  for (const turn of [0, 1.05, 2.1]) {
    part.add('gloss', new TorusGeometry(1.045, 0.06, 6, pick(detail, 48, 24, 12)), {
      at: [4.5, 1.12, 0.1],
      turn: [0.35, turn, 0],
      colour: turn === 1.05 ? BLUE : RED,
    });
  }
  plainBlock(part, [1.7, 0.7, 0.8], [-5.0, 0.43, 5.1], GREEN, detail, [0, 0.4, 0]);
  part.add('gloss', new CylinderGeometry(0.42, 0.42, 1.5, pick(detail, 26, 13, 7)), {
    at: [4.9, 0.5, 5.2],
    turn: [Math.PI / 2, 0, 0.6],
    colour: RED,
  });
  part.add('gloss', new ConeGeometry(0.62, 1.15, pick(detail, 28, 14, 8)), {
    at: [-5.0, 0.65, -5.1],
    colour: BLUE,
  });
  toyTop(
    part,
    [GREEN, RED, BLUE],
    { at: [4.7, 0.1, -5.05], turn: [0.3, 0, 0.75], size: 1.5 },
    detail,
  );
  if (detail < 2) {
    // The string that set the top going hangs down over the side.
    part.add(
      'cloth',
      tube(
        [
          [0.5, floor + 4.1, 0.2],
          [1.7, floor + 2.6, 0.6],
          [2.55, floor + 0.62, 0.5],
          [2.75, floor - 1.2, 0.5],
          [2.8, floor - 1.5, 0.5],
        ],
        0.05,
        detail,
      ),
      { colour: '#ffffff' },
    );
    part.add('gloss', blob(detail, 14), { at: [2.8, floor - 1.6, 0.5], size: 0.16, colour: RED });
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
