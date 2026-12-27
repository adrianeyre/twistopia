import { TorusGeometry } from 'three';
import { feather, nameboard, pelicanHead } from '../kit/boats.ts';
import { EAVES, LEFT, LENGTH, POST_X, RIGHT, TOP, bays, block, platform } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { bar, bulb, lantern, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';

/** A stand on the quay under a striped awning, with pelicans on its posts. */
const [WHITE, SKY, NAVY, BEAK, TIMBER] = ['#fbfaf5', '#58a8dc', '#24507f', '#ff9a2e', '#c4a47a'];
const STRIPES = 24;
const [FROM, TO] = [LEFT - 0.45, RIGHT + 0.75];

const height = (x: number): number => {
  const share = (x - FROM) / (TO - FROM);
  return EAVES + 0.35 + 1.15 * Math.sin(share * Math.PI) ** 0.75;
};

/** Canvas in broad stripes, sagging a little between the poles, with scallops along the edge. */
function awning(part: Part, detail: Detail): void {
  const [across, each] = [pick(detail, 22, 12, 6), pick(detail, 4, 2, 1)];
  const long = LENGTH + 0.5;
  for (let stripe = 0; stripe < STRIPES; stripe++) {
    const at =
      (drop: number) =>
      (u: number, v: number): Point => {
        const z = 0.25 - ((stripe + v) / STRIPES) * long;
        const x = FROM + (TO - FROM) * u;
        const sag = 0.07 * Math.abs(Math.sin(((z + 0.25) / (LENGTH - 0.5)) * Math.PI * 6));
        return [x, height(x) - sag - drop, z];
      };
    const colour = stripe % 2 ? WHITE : SKY;
    part.add('cloth', sheet(across, each, at(0)), { colour });
    for (const x of [FROM, TO]) {
      const steps = pick(detail, 8, 5, 2);
      part.add(
        'cloth',
        sheet(steps, 1, (u, v) => {
          const z = 0.25 - ((stripe + u) / STRIPES) * long;
          return [
            x + Math.sign(x) * 0.02,
            height(x) + 0.03 - v * (0.16 + 0.24 * Math.sin(u * Math.PI)),
            z,
          ];
        }),
        { colour: stripe % 2 ? SKY : WHITE },
      );
    }
  }
  for (const x of [FROM, TO]) {
    bar(
      part,
      'gloss',
      [x, height(x) + 0.03, 0.3],
      [x, height(x) + 0.03, -LENGTH - 0.3],
      0.07,
      NAVY,
      detail,
    );
  }
  for (const z of bays(6)) {
    const line = Array.from({ length: 13 }, (_, index): Point => {
      const x = FROM + ((TO - FROM) * index) / 12;
      return [x, height(x) - 0.05, z];
    });
    part.add('gloss', tube(line, 0.06, detail), { colour: WHITE });
  }
}

/** A stout mooring post, white at the top, with rope wound round it. */
function post(part: Part, x: number, z: number, top: number, detail: Detail): void {
  bar(part, 'wood', [x, 0, z], [x, top, z], 0.15, TIMBER, detail);
  bar(part, 'gloss', [x, 2.75, z], [x, 3.35, z], 0.163, SKY, detail);
  if (detail === 2) return;
  for (let turn = 0; turn < 6; turn++) {
    part.add('cloth', new TorusGeometry(0.165, 0.035, 5, pick(detail, 18, 10, 6)), {
      at: [x, 2.1 + turn * 0.068, z],
      turn: [Math.PI / 2, 0, 0],
      colour: '#efe0b8',
    });
  }
}

/** A small pelican that sits and watches the boats. It faces +Z. */
function watcher(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', blob(detail, 18), {
    at: [0, 0.42, -0.1],
    turn: [-0.35, 0, 0],
    size: [0.34, 0.36, 0.52],
    colour: WHITE,
  });
  part.add(
    'gloss',
    tube(
      [
        [0, 0.55, 0.2],
        [0, 0.8, 0.36],
        [0, 1.02, 0.24],
        [0, 1.2, 0.2],
      ],
      0.12,
      detail,
    ),
    { colour: WHITE },
  );
  for (const side of [-1, 1]) {
    for (const [index, colour] of [WHITE, '#dfe6ea', '#8d9aa8', '#46525f'].entries()) {
      if (detail === 2 && index < 3) continue;
      feather(
        part,
        [side * (0.33 - index * 0.012), 0.62 - index * 0.09, 0.2 - index * 0.13],
        [side * -0.12, -0.25, -1],
        [side, 0.2, 0],
        [0.75, 0.26],
        colour,
        detail,
      );
    }
    bar(part, 'gloss', [side * 0.12, 0, 0], [side * 0.12, 0.2, 0], 0.035, BEAK, detail);
  }
  part.join(pelicanHead({ white: WHITE, beak: BEAK, pouch: '#ffc861' }, detail), {
    at: [0, 1.28, 0.24],
    turn: [0.35, 0, 0],
    size: 0.36,
  });
  return part;
}

/** A life ring that faces +X. */
function ring(part: Part, at: Point, size: number, detail: Detail): void {
  const own = new Part();
  for (let index = 0; index < 8; index++) {
    own.add(
      'gloss',
      new TorusGeometry(
        size,
        size * 0.27,
        pick(detail, 12, 7, 4),
        pick(detail, 6, 3, 2),
        Math.PI / 4,
      ),
      { turn: [0, 0, (index * Math.PI) / 4], colour: index % 2 ? WHITE : '#e8503a' },
    );
  }
  part.join(own, { at, turn: [0, Math.PI / 2, 0] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#b9b6ab',
      floor: 'boards',
      deck: '#d8bd92',
      skirt: SKY,
      skirtMaterial: 'gloss',
      line: '#ffd23f',
      step: '#c9ab7c',
      desk: BEAK,
    },
    detail,
  );
  awning(part, detail);
  for (const z of bays(6)) {
    for (const x of POST_X) post(part, x, z, height(x) - 0.26, detail);
  }
  // Pelicans sit along the ridge and look down at the queue.
  for (const [z, turn] of [
    [-2.2, 1.2],
    [-9, 1.9],
    [-10.1, 1.1],
    [-15.6, 2.2],
  ] as const) {
    part.join(watcher(detail), {
      at: [2.0, height(2.0) - 0.04, z],
      turn: [0, turn, 0],
      size: z === -9 ? 1.25 : 1.05,
    });
  }
  nameboard(
    part,
    {
      text: 'PELICAN PLUNGE',
      high: 0.44,
      board: NAVY,
      edge: WHITE,
      letters: '#ffd23f',
      material: 'gloss',
    },
    [RIGHT + 0.92, EAVES + 0.34, -LENGTH / 2],
    Math.PI / 2,
    detail,
  );
  for (const z of [-5.1, -12.9]) ring(part, [RIGHT + 0.95, EAVES + 0.34, z], 0.42, detail);
  // Rope swags along the wall beside the water, between painted floats.
  block(part, 'gloss', [0.16, 0.7, LENGTH - 0.7], [LEFT, 0.45, -LENGTH / 2], WHITE, detail);
  block(part, 'gloss', [0.24, 0.12, LENGTH - 0.6], [LEFT, 0.85, -LENGTH / 2], NAVY, detail);
  if (detail < 2) {
    for (let index = 0; index < 12; index++) {
      const z = -0.95 - index * 1.46;
      part.add('gloss', blob(detail, 14), {
        at: [LEFT - 0.17, 0.52, z],
        size: [0.13, 0.2, 0.13],
        colour: ['#e8503a', '#ffd23f', BEAK][index % 3] as string,
      });
      part.add(
        'cloth',
        tube(
          [
            [LEFT - 0.13, 0.76, z],
            [LEFT - 0.15, 0.42, z - 0.73],
            [LEFT - 0.13, 0.76, z - (index < 11 ? 1.46 : 0.8)],
          ],
          0.03,
          detail === 0 ? 1 : 2,
        ),
        { colour: '#efe0b8' },
      );
    }
    for (let index = 0; index < 6; index++) {
      const z = -1.6 - index * 2.96;
      lantern(part, [2.6, EAVES + 0.35, z], 0.42, detail);
      bar(part, 'metal', [2.6, EAVES + 0.6, z], [2.6, height(2.6) - 0.12, z], 0.02, NAVY, detail);
    }
    for (let light = 0; light < 34; light++) {
      bulb(part, [TO + 0.06, height(TO) + 0.05, -0.2 - light * 0.533], 0.05, detail);
    }
    // Buckets of fish and coils of rope wait on the platform.
    for (const [z, colour] of [
      [-1.3, '#e8503a'],
      [-1.95, SKY],
      [-10.9, '#ffd23f'],
      [-16.7, '#e8503a'],
    ] as const) {
      bar(part, 'gloss', [3.95, TOP, z], [3.95, TOP + 0.42, z], 0.23, colour, detail);
      part.add('metal', new TorusGeometry(0.235, 0.025, 6, 20), {
        at: [3.95, TOP + 0.42, z],
        turn: [Math.PI / 2, 0, 0],
        colour: '#c3ccd2',
      });
      for (let fish = 0; fish < 4; fish++) {
        feather(
          part,
          [3.95 + Math.sin(fish * 1.6) * 0.09, TOP + 0.36, z + Math.cos(fish * 1.6) * 0.09],
          [Math.sin(fish * 1.6) * 0.35, 1, Math.cos(fish * 1.6) * 0.35],
          [Math.cos(fish * 1.6), 0, -Math.sin(fish * 1.6)],
          [0.36, 0.15],
          fish % 2 ? '#8fb9d4' : '#c9dde8',
          detail,
        );
      }
    }
    for (let turn = 0; turn < 4; turn++) {
      part.add('cloth', new TorusGeometry(0.3 - turn * 0.012, 0.05, 6, 22), {
        at: [3.85, TOP + 0.05 + turn * 0.09, -7.4],
        turn: [Math.PI / 2, 0, 0],
        colour: '#efe0b8',
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.45,
} satisfies ModelSource;
