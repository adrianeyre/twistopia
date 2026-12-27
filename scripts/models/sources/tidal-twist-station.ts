import { TorusGeometry } from 'three';
import { anemone, coral, nameboard, skin, starfish } from '../kit/boats.ts';
import { EAVES, LEFT, LENGTH, POST_X, RIGHT, TOP, bays, block, platform } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { bar, bulb, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { blob } from '../kit/round.ts';

const [CORAL, SHELL, CREAM, TEAL, PEARL] = ['#ff8a70', '#ffc2a8', '#fff1dd', '#2a9d96', '#fdf7ff'];
const RIBS = 11;
const HALF = LENGTH / 6 + 0.12;

/** One great scallop shell over a third of the station, opening towards the people. */
function shell(part: Part, middle: number, colours: readonly string[], detail: Detail): void {
  const [from, to] = [LEFT - 0.5, RIGHT + 0.75];
  const at =
    (inset: number) =>
    (u: number, v: number): Point => {
      const ridge = Math.abs(Math.sin(u * RIBS * Math.PI));
      // Narrow at the hinge, over the water, and soon as wide as its third of the station.
      const wide = HALF * Math.min(1, 0.42 + 1.05 * v ** 0.62);
      const reach = v * (0.95 + 0.05 * ridge * v);
      const rise = Math.sin(Math.min(1, v * 1.02) * Math.PI * 0.86) ** 0.8;
      return [
        from + (to - from) * reach,
        EAVES + 0.28 + rise * 1.35 * (1 - 0.35 * (u * 2 - 1) ** 2) + ridge * 0.13 * v - inset,
        middle + (u * 2 - 1) * wide,
      ];
    };
  const [across, along] = [RIBS * pick(detail, 6, 3, 1), pick(detail, 20, 10, 4)];
  part.add('gloss', skin(across, along, at(0), [1.5, -20, middle]), {
    colour: (x) => colours[Math.floor((x - from) * 1.9) % colours.length] as string,
  });
  part.add('gloss', skin(across, along, at(0.06), [1.5, 30, middle]), { colour: PEARL });
  // A pearly rim along the open edge.
  const edge = at(0.03);
  part.add(
    'gloss',
    tube(
      Array.from({ length: RIBS * 2 + 1 }, (_, index) => edge(index / (RIBS * 2), 1)),
      0.07,
      detail === 0 ? 1 : detail,
    ),
    { colour: CREAM },
  );
  if (detail === 2) return;
  for (let rib = 0; rib < RIBS; rib++) {
    const [x, y, z] = edge((rib + 0.5) / RIBS, 1);
    bulb(part, [x + 0.07, y, z], 0.065, detail);
  }
}

/** A trunk of coral that holds up the roof, with short branches. */
function trunk(part: Part, x: number, z: number, high: number, colour: string, detail: Detail) {
  const lean = Math.sin(z * 2.1) * 0.05;
  part.add(
    'gloss',
    sweep({
      path: [
        [x, 0, z],
        [x + lean, 1.4, z + lean],
        [x - lean, 2.8, z - lean],
        [x, high, z],
      ],
      rows: pick(detail, 22, 10, 4),
      sides: pick(detail, 14, 8, 5),
      radius: (along) => 0.13 + 0.1 * (1 - Math.min(1, along * 5)) + 0.012 * Math.sin(along * 60),
    }),
    { colour },
  );
  if (detail === 2) return;
  for (const [y, side] of [
    [2.75, 1],
    [3.1, -1],
  ] as const) {
    const [from, to, tip]: [Point, Point, Point] = [
      [x, y, z],
      [x, y + 0.4, z + side * 0.42],
      [x, y + 0.82, z + side * 0.52],
    ];
    part.add('gloss', tube([from, to, tip], 0.075, detail), { colour });
    part.add('gloss', blob(detail, 12), { at: tip, size: 0.1, colour: CREAM });
    part.add('gloss', tube([to, [x, y + 0.6, z + side * 0.78]], 0.055, detail), { colour });
    part.add('gloss', blob(detail, 12), {
      at: [x, y + 0.6, z + side * 0.78],
      size: 0.08,
      colour: CREAM,
    });
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#e6d3a8',
      floor: 'slabs',
      deck: '#f3e3c0',
      skirt: TEAL,
      skirtMaterial: 'gloss',
      line: CORAL,
      step: '#e2cb9b',
      desk: '#ffb52e',
    },
    detail,
  );
  for (const [index, z] of bays(6).entries()) {
    trunk(part, POST_X[0], z, EAVES + 0.42, index % 2 ? CORAL : '#ffa53c', detail);
    trunk(part, POST_X[1], z, EAVES + 0.75, index % 2 ? '#ffa53c' : CORAL, detail);
  }
  const looks = [
    [CORAL, SHELL, CREAM, SHELL],
    [TEAL, '#7fd6cc', CREAM, '#7fd6cc'],
    [CORAL, SHELL, CREAM, SHELL],
  ];
  looks.forEach((colours, index) =>
    shell(part, -LENGTH / 6 - (index * LENGTH) / 3, colours, detail),
  );
  // Beams of driftwood carry the shells.
  for (const [x, y] of [
    [POST_X[0], EAVES + 0.36],
    [POST_X[1], EAVES + 0.66],
  ] as const) {
    bar(part, 'wood', [x, y, 0.1], [x, y, -LENGTH - 0.1], 0.11, '#c8ab7e', detail);
  }
  nameboard(
    part,
    { text: 'TIDAL TWIST', high: 0.5, board: TEAL, edge: CREAM, letters: CREAM, material: 'gloss' },
    [RIGHT + 0.62, EAVES + 0.3, -LENGTH / 2],
    Math.PI / 2,
    detail,
  );
  // Lanterns made of sea urchins hang under the shells.
  if (detail < 2) {
    for (let index = 0; index < 6; index++) {
      const z = -1.5 - index * 3;
      bar(part, 'cloth', [2.5, EAVES - 0.2, z], [2.5, EAVES + 1.4, z], 0.015, '#c8ab7e', detail);
      part.add('bulb', blob(detail, 18), {
        at: [2.5, EAVES - 0.38, z],
        size: [0.24, 0.19, 0.24],
        colour: '#ffe9b0',
      });
      for (let rib = 0; rib < 5; rib++) {
        part.add('gold', new TorusGeometry(0.235, 0.012, 4, 20), {
          at: [2.5, EAVES - 0.38, z],
          turn: [0, (rib / 5) * Math.PI, 0],
          size: [1, 0.8, 1],
          colour: CORAL,
        });
      }
    }
  }
  // Rock pools stand in the corners of the platform.
  for (const [z, tall, colour] of [
    [-1.2, 0.95, '#ff7f9f'],
    [-7.3, 1.05, '#b06ad8'],
    [-10.8, 0.95, '#ffa53c'],
    [-16.8, 1.05, '#ff7f9f'],
  ] as const) {
    part.add('matte', blob(detail, 14), {
      at: [3.9, TOP + 0.02, z],
      size: [0.4, 0.2, 0.55],
      colour: '#c9a878',
    });
    coral(part, [3.95, TOP + 0.14, z - 0.12], tall, colour, detail);
    anemone(part, [3.82, TOP + 0.13, z + 0.32], 0.26, ['#4fae7a', '#c8f0a0'], detail);
  }
  // Starfish climb the wall beside the water.
  block(part, 'gloss', [0.18, 0.72, LENGTH - 0.7], [LEFT, 0.46, -LENGTH / 2], CREAM, detail);
  part.add(
    'gloss',
    tube(
      Array.from({ length: 37 }, (_, index): Point => [
        LEFT,
        0.84 + 0.06 * Math.sin(index * 1.05),
        -0.4 - index * 0.478,
      ]),
      0.11,
      detail === 0 ? 1 : detail,
    ),
    { colour: TEAL },
  );
  for (let index = 0; index < pick(detail, 9, 9, 4); index++) {
    starfish(
      part,
      [LEFT - 0.1, 0.45, -1.2 - index * 1.95],
      [0, 0, Math.PI / 2],
      0.3,
      ['#ffb52e', CORAL, '#8a5fd0'][index % 3] as string,
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.45,
} satisfies ModelSource;
