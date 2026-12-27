import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import {
  PAINT,
  bar,
  bulb,
  finial,
  lathe,
  ring,
  rounded,
  sheet,
  tube,
  twistedPole,
} from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import {
  around,
  blob,
  coil,
  cycle,
  halo,
  lettering,
  polar,
  roof,
  surroundings,
} from '../kit/round.ts';

const DECK = 5.75;
/** Heights on the deck are measured from its top. */
const CEILING = 4.5;
const EAVES = 6.2;

const SEA = {
  deep: '#14506e',
  water: '#1f8f9c',
  shallow: '#7fd0c8',
  foam: '#f2f7ee',
  shell: '#ee8f78',
  blush: '#d9503f',
  pearl: '#fbe6cf',
  sand: '#e6cf9f',
  coral: '#e4574a',
  rock: '#7b8791',
} as const;

/** A scallop shell, open like a fan. It stands on its hinge and faces +Z. */
function scallop(part: Part, detail: Detail, placing: Parameters<Part['add']>[2]): void {
  const ribs = 9;
  const shape = (flip: boolean) =>
    sheet(
      pick(detail, 45, 18, 9),
      pick(detail, 8, 4, 2),
      (u, v) => {
        const angle = (u - 0.5) * 2.5;
        const rib = Math.abs(Math.sin(u * ribs * Math.PI));
        const reach = 0.12 + v * (0.86 + rib * 0.07) * (1 - 0.12 * Math.abs(u - 0.5) ** 2);
        const dish = Math.sin(v * 2.2) * 0.2 + rib * 0.05 * v - (flip ? 0.03 : 0);
        return [Math.sin(angle) * reach, Math.cos(angle) * reach, dish];
      },
      flip,
    );
  for (const flip of [false, true]) part.add('gloss', shape(flip), placing);
}

/** A branching coral. */
function coral(
  part: Part,
  at: readonly [number, number, number],
  size: number,
  colour: string,
  detail: Detail,
  depthMost = 2,
) {
  const grow = (
    x: number,
    y: number,
    z: number,
    angle: number,
    tilt: number,
    long: number,
    depth: number,
  ) => {
    const [nx, ny, nz] = [
      x + Math.sin(angle) * Math.sin(tilt) * long,
      y + Math.cos(tilt) * long,
      z + Math.cos(angle) * Math.sin(tilt) * long,
    ];
    const thick = 0.075 * size * 0.74 ** depth;
    bar(part, 'gloss', [x, y, z], [nx, ny, nz], thick, colour, detail === 0 ? 1 : 2);
    if (detail < 2)
      part.add('gloss', new SphereGeometry(thick * 1.15, 7, 5), { at: [nx, ny, nz], colour });
    if (depth >= pick(detail, depthMost, 2, 1)) return;
    for (let twig = 0; twig < 3; twig++) {
      grow(
        nx,
        ny,
        nz,
        angle + twig * 2.1 + random(),
        0.35 + random() * 0.5,
        long * 0.72,
        depth + 1,
      );
    }
  };
  grow(...at, random() * 6, 0.1, 0.42 * size, 0);
}

function weed(
  part: Part,
  [x, y, z]: readonly [number, number, number],
  high: number,
  colour: string,
  detail: Detail,
) {
  const [phase, angle] = [random() * 6, random() * 3];
  for (const flip of [false, true]) {
    part.add(
      'leaf',
      sheet(
        1,
        pick(detail, 9, 5, 2),
        (u, v) => {
          const sway = Math.sin(v * 5 + phase) * 0.12 * v;
          const wide = (u - 0.5) * 0.17 * Math.sin(Math.PI * (0.12 + v * 0.86));
          return [
            x + Math.cos(angle) * wide + sway,
            y + v * high,
            z + Math.sin(angle) * wide + sway * 0.6,
          ];
        },
        flip,
      ),
      { colour },
    );
  }
}

/** The outline of the shell roof, from its hinge at the top to its edge. */
const shellAt = (share: number): [number, number] => {
  const end = 1.36;
  const fall = (Math.cos(share * end) - Math.cos(end)) / (1 - Math.cos(end));
  return [
    0.35 + ((EAVES + 0.1) * Math.sin(share * end)) / Math.sin(end),
    CEILING + 0.5 + 2.9 * fall,
  ];
};

function deck(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 72, 36, 16);
  const rings = pick(detail, 9, 4, 2);
  for (let index = 0; index < rings; index++) {
    const inner = 1 + ((DECK - 1) * index) / rings;
    const outer = 1 + ((DECK - 1) * (index + 1)) / rings - (detail === 0 ? 0.012 : 0);
    part.add(
      'wood',
      lathe(
        [
          [outer, -0.1],
          [outer, 0],
          [(inner + outer) / 2, 0],
          [inner, 0],
        ],
        sides,
      ),
      {
        colour: index % 3 === 2 ? '#8fbcb4' : '#c8b48b',
        vary: 0.08,
      },
    );
  }
  // A skirt of waves round the edge of the deck.
  part.add(
    'gloss',
    sheet(
      pick(detail, 288, 120, 48),
      pick(detail, 3, 1, 1),
      (u, v) => {
        const angle = u * Math.PI * 2;
        const wave = Math.abs(Math.sin(angle * 12)) ** 0.8;
        return polar(angle, DECK + 0.1 - v * 0.04, 0.05 - v * (0.18 + wave * 0.13));
      },
      true,
    ),
    { colour: SEA.water },
  );
  part.add('gloss', ring(DECK + 0.06, 0.06, detail), {
    turn: [Math.PI / 2, 0, 0],
    colour: SEA.foam,
  });

  // The middle: a reef in a ring of portholes.
  part.add(
    'gloss',
    lathe(
      [
        [1.62, 0],
        [1.62, 0.26],
        [1.5, 0.34],
        [1.34, 0.42],
        [1.3, 3.75],
        [1.5, 3.9],
        [1.62, 4.1],
        [1.95, 4.3],
        [2.1, 4.52],
      ],
      pick(detail, 48, 24, 12),
    ),
    { colour: (_, y) => (y < 0.4 ? SEA.sand : y > 3.8 ? SEA.pearl : y < 2 ? SEA.deep : SEA.water) },
  );
  around(8, (angle, index) => {
    const out = (radius: number, y: number, side = 0): [number, number, number] => {
      const [x, , z] = polar(angle, radius, y);
      return [x + Math.cos(angle) * side, y, z - Math.sin(angle) * side];
    };
    const turn: [number, number, number] = [0, angle, 0];
    part.add('glass', new CylinderGeometry(0.33, 0.33, 0.06, pick(detail, 28, 14, 8)), {
      at: out(1.32, 2.55),
      turn: [Math.PI / 2, 0, -angle],
      colour: '#bfeaf2',
    });
    if (detail === 2) return;
    part.add('gold', new TorusGeometry(0.35, 0.06, 8, pick(detail, 32, 16, 8)), {
      at: out(1.35, 2.55),
      turn,
      colour: PAINT.gold,
    });
    around(8, (bolt) =>
      part.add('gold', blob(1), {
        at: out(1.4, 2.55 + Math.cos(bolt) * 0.35, Math.sin(bolt) * 0.35),
        size: 0.03,
        colour: PAINT.brass,
      }),
    );
    // A little fish swims behind each porthole.
    part.add('gloss', blob(1), {
      at: out(1.36, 2.52),
      turn,
      size: [0.14, 0.085, 0.03],
      colour: cycle([PAINT.yellow, SEA.coral, SEA.blush], index),
    });
    part.add('gloss', new CylinderGeometry(0, 0.09, 0.1, 4), {
      at: out(1.37, 2.52, 0.15),
      turn: [0, angle, Math.PI / 2],
      size: [1, 1, 0.3],
      colour: cycle([PAINT.yellow, SEA.coral, SEA.blush], index),
    });
    scallop(part, detail, {
      at: out(1.4, 1.2),
      turn,
      size: 0.55,
      colour: index % 2 ? SEA.shell : SEA.pearl,
    });
    part.add('gloss', blob(detail), { at: out(1.52, 1.42), size: 0.075, colour: SEA.pearl });
    const edge = angle + Math.PI / 8;
    coral(part, polar(edge, 1.42, 0.34), 1.15, index % 2 ? SEA.coral : PAINT.yellow, detail);
    weed(part, polar(edge + 0.14, 1.5, 0.3), 1.6 + random() * 0.8, '#3f9a5f', detail);
    weed(part, polar(edge - 0.14, 1.5, 0.3), 1.2 + random() * 0.8, '#58b06a', detail);
    bar(part, 'gold', polar(edge, 1.34, 1.9), polar(edge, 1.34, 3.7), 0.035, PAINT.gold, detail);
  });

  // The ceiling, like water seen from below, with strings of bubbles hanging from it.
  part.add(
    'gloss',
    sheet(pick(detail, 72, 36, 16), pick(detail, 12, 5, 2), (u, v) => {
      const angle = u * Math.PI * 2;
      const radius = 1.9 + (EAVES - 1.9) * v;
      return polar(
        angle,
        radius,
        CEILING + Math.sin(radius * 5 + Math.sin(angle * 6) * 1.4) * 0.05,
      );
    }),
    { colour: (x, _, z) => (Math.sin(Math.hypot(x, z) * 5 + 1) > 0.2 ? SEA.shallow : '#a5dfd6') },
  );
  const ribs = 20;
  around(ribs, (angle, index) => {
    if (detail === 2) return;
    bar(
      part,
      'gloss',
      polar(angle, 2, CEILING - 0.05),
      polar(angle, EAVES - 0.05, CEILING - 0.05),
      0.045,
      SEA.pearl,
      detail,
    );
    for (let light = 0; light < 5; light++)
      bulb(part, polar(angle, 2.4 + light * 0.85, CEILING - 0.11), 0.045, detail);
    const between = angle + Math.PI / ribs;
    let y = CEILING - 0.05;
    for (let bubble = 0; bubble < 3 + (index % 3); bubble++) {
      const size = 0.05 + random() * 0.07;
      y -= size * 2 + 0.03;
      part.add('glass', new SphereGeometry(size, pick(detail, 10, 6, 4), pick(detail, 8, 5, 3)), {
        at: polar(between, 5.62, y),
        colour: '#d6f3f5',
      });
    }
  });

  // The roof is one great scallop shell, ribbed and blushing towards its hinge.
  const shellColour = (down: number) =>
    down < 0.32
      ? SEA.blush
      : down < 0.38
        ? SEA.foam
        : down < 0.62
          ? '#e26a58'
          : down < 0.67
            ? SEA.foam
            : down < 0.88
              ? SEA.shell
              : SEA.pearl;
  roof(
    part,
    {
      outline: shellAt,
      panels: ribs,
      material: 'gloss',
      colours: [shellColour],
      puff: 0.24,
      lining: SEA.pearl,
      tongue: 0.34,
    },
    detail,
  );
  // Rows of bulbs follow the bands of colour across the shell.
  for (const [share, count] of [
    [0.36, 20],
    [0.65, 40],
    [0.86, 40],
  ] as const) {
    const [radius, height] = shellAt(share);
    halo(part, radius + 0.03, height + 0.03, count, 0.045, detail);
  }
  // Curling waves stand in for the usual rounding boards, over a band that closes the gap.
  part.add('gloss', new CylinderGeometry(EAVES, EAVES, 1.1, pick(detail, 72, 36, 16), 1, true), {
    at: [0, CEILING + 0.1, 0],
    colour: SEA.deep,
  });
  part.add(
    'cloth',
    new CylinderGeometry(EAVES - 0.03, EAVES - 0.03, 1.1, pick(detail, 72, 36, 16), 1, true),
    {
      at: [0, CEILING + 0.1, 0],
      colour: SEA.shallow,
    },
  );
  const waves = 32;
  around(waves, (angle, index) => {
    const half = Math.PI / waves;
    // Each wave climbs slowly and falls over at the front, as a breaker does.
    const crest = (u: number) => (u < 0.72 ? (u / 0.72) ** 1.6 : ((1 - u) / 0.28) ** 0.6);
    for (const layer of [0, 1]) {
      part.add(
        'gloss',
        sheet(pick(detail, 14, 6, 3), pick(detail, 4, 2, 1), (u, v) => {
          const y = CEILING - 0.42 + v * (0.28 + crest(u) * 0.66 - layer * 0.24);
          return polar(
            angle + (u - 0.5 + layer * 0.5) * 2 * half + v ** 2 * crest(u) * 0.03,
            EAVES + 0.06 + layer * 0.06,
            y,
          );
        }),
        {
          colour: (_, y) =>
            y > CEILING + 0.3 - layer * 0.2
              ? SEA.foam
              : layer
                ? SEA.shallow
                : index % 2
                  ? SEA.water
                  : '#2ba6ae',
        },
      );
    }
    if (detail === 2) return;
    part.add('gold', new TorusGeometry(0.13, 0.022, 5, pick(detail, 16, 9, 6), 4.6), {
      at: polar(angle, EAVES + 0.17, CEILING + 0.12),
      turn: [0, angle, index % 2 ? 0.5 : 2.4],
      colour: PAINT.gold,
    });
    bulb(part, polar(angle + half, EAVES + 0.16, CEILING - 0.36), 0.05, detail);
  });
  part.add('gold', ring(EAVES + 0.1, 0.045, detail), {
    at: [0, CEILING - 0.44, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  halo(part, EAVES + 0.3, CEILING + 0.5, ribs * 2, 0.045, detail);
  // A pearl on a golden stand.
  part.add(
    'gold',
    lathe(
      [
        [0.7, 7.78],
        [0.62, 7.92],
        [0.34, 8.0],
        [0.24, 8.2],
        [0.4, 8.4],
        [0.3, 8.36],
      ],
      pick(detail, 28, 14, 8),
    ),
    { colour: PAINT.gold },
  );
  around(
    8,
    (angle) =>
      detail < 2 &&
      scallop(part, 1, {
        at: polar(angle, 0.5, 7.92),
        turn: [0.5, angle, 0],
        size: 0.32,
        colour: SEA.pearl,
      }),
  );
  part.add('gloss', blob(detail, 26), { at: [0, 8.72, 0], size: 0.42, colour: SEA.pearl });
  return part;
}

interface Coat {
  readonly body: string;
  readonly belly: string;
  readonly fin: string;
  readonly saddle: string;
}

const seatOn = (part: Part, colour: string, cell: number) => {
  const seat = carve(
    0.04,
    blend(
      0.05,
      egg([0, -0.06, 0.02], [0.2, 0.085, 0.28]),
      limb([-0.11, 0.05, 0.25], [0.11, 0.05, 0.25], 0.05),
      limb([-0.05, 0.04, -0.2], [0.05, 0.04, -0.2], 0.04),
    ),
    egg([0, 0.12, 0.04], [0.16, 0.11, 0.16]),
  );
  part.add(
    'gloss',
    sculpt(seat, [-0.28, -0.2, -0.32], [0.28, 0.16, 0.36], cell, () => colour),
  );
};

/** Reins, stirrups and beads, which every mount has. */
function tack(part: Part, colour: string, chin: readonly [number, number, number], detail: Detail) {
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          [side * 0.1, chin[1], chin[2]],
          [side * 0.2, chin[1] - 0.12, chin[2] * 0.62],
          [side * 0.05, 0.14, -0.3],
        ],
        0.012,
        detail,
      ),
      { colour },
    );
    part.add('metal', new CylinderGeometry(0.01, 0.01, 0.42, 5), {
      at: [side * 0.275, -0.28, -0.05],
      colour: PAINT.iron,
    });
    part.add('gold', new TorusGeometry(0.06, 0.012, 6, 14), {
      at: [side * 0.28, -0.53, -0.05],
      turn: [0, Math.PI / 2, 0],
      colour: PAINT.brass,
    });
  }
}

/** A sea horse, with the rider's seat at the origin. It faces -Z. */
function seaHorse(coat: Coat, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.034, 0.06, 0.11);
  const spine: readonly (readonly [number, number, number, number])[] = [
    [0, 0.34, -0.72, 0.12],
    [0, 0.12, -0.6, 0.125],
    [0, -0.14, -0.4, 0.19],
    [0, -0.26, -0.08, 0.235],
    [0, -0.3, 0.2, 0.2],
    [0, -0.4, 0.42, 0.14],
    [0, -0.56, 0.52, 0.1],
    [0, -0.7, 0.42, 0.08],
    [0, -0.735, 0.24, 0.066],
    [0, -0.66, 0.13, 0.052],
    [0, -0.57, 0.19, 0.042],
    [0, -0.585, 0.27, 0.034],
  ];
  const head = blend(
    0.06,
    egg([0, 0.42, -0.79], [0.115, 0.125, 0.15]),
    limb([0, 0.38, -0.88], [0, 0.29, -1.1], 0.062, 0.045),
    ball([0, 0.285, -1.11], 0.058),
    mirrored(limb([0.05, 0.5, -0.74], [0.1, 0.62, -0.68], 0.03, 0.012)),
  );
  const body = blend(
    0.05,
    coil(spine, detail === 2 ? undefined : { depth: 0.017, each: 0.085 }),
    head,
  );
  part.add(
    'gloss',
    sculpt(body, [-0.3, -0.86, -1.22], [0.3, 0.7, 0.7], cell, (x, y, z) => {
      // The belly runs down the front of the neck and under the body.
      const isBelly =
        z < -0.3 ? z < -0.62 - y * 0.5 && Math.abs(x) < 0.13 && y < 0.28 : y < -0.38 && z < 0.3;
      return isBelly ? coat.belly : coat.body;
    }),
  );
  seatOn(part, coat.saddle, cell);
  // Fins: one on its back, one on each cheek, and a crest down the neck.
  const fan = (
    at: readonly [number, number, number],
    turn: readonly [number, number, number],
    size: number,
  ) => {
    for (const flip of [false, true]) {
      part.add(
        'gloss',
        sheet(
          pick(detail, 15, 8, 3),
          pick(detail, 3, 2, 1),
          (u, v) => {
            const angle = (u - 0.5) * 2;
            const rib = Math.abs(Math.sin(u * Math.PI * 5));
            const reach = 0.1 + v * (0.9 + rib * 0.1);
            return [
              Math.sin(angle) * reach,
              Math.cos(angle) * reach,
              rib * 0.07 * v + (flip ? -0.02 : 0.02),
            ];
          },
          flip,
        ),
        { at, turn, size, colour: coat.fin },
      );
    }
  };
  fan([0, -0.2, 0.34], [-1.0, Math.PI / 2, 0], 0.36);
  for (const side of [-1, 1]) fan([side * 0.11, 0.3, -0.68], [0.3, side * 1.25, -side * 1.3], 0.2);
  for (let index = 0; index < pick(detail, 6, 4, 2); index++) {
    const share = index / 5;
    part.add('gloss', new CylinderGeometry(0, 0.05, 0.16, 6), {
      at: [0, 0.55 - share * 0.42, -0.7 + share * 0.2 + share ** 2 * 0.06],
      turn: [0.5 + share * 0.9, 0, 0],
      size: [0.45, 1, 1],
      colour: coat.fin,
    });
  }
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', blob(1), {
      at: [side * 0.1, 0.45, -0.85],
      size: [0.02, 0.036, 0.036],
      colour: SEA.foam,
    });
    part.add('gloss', blob(1), {
      at: [side * 0.113, 0.45, -0.862],
      size: [0.012, 0.022, 0.022],
      colour: '#17120e',
    });
  }
  // A coronet, and a collar of pearls.
  part.add('gold', new CylinderGeometry(0.085, 0.07, 0.05, 14, 1, true), {
    at: [0, 0.555, -0.78],
    colour: PAINT.gold,
  });
  around(7, (angle) => {
    const [x, , z] = polar(angle, 0.08, 0);
    part.add('gold', new CylinderGeometry(0, 0.02, 0.08, 5), {
      at: [x, 0.61, z - 0.78],
      colour: PAINT.gold,
    });
    part.add('gloss', blob(1), { at: [x, 0.655, z - 0.78], size: 0.014, colour: SEA.pearl });
  });
  around(16, (angle) =>
    part.add('gloss', blob(1), {
      at: [Math.sin(angle) * 0.155, 0.04 + Math.cos(angle) * 0.09, -0.53 - Math.cos(angle) * 0.13],
      size: 0.024,
      colour: SEA.pearl,
    }),
  );
  tack(part, coat.saddle, [0, 0.31, -1.02], detail);
  return part;
}

/** A leaping dolphin. */
function dolphin(coat: Coat, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.032, 0.058, 0.11);
  const mirroredFin = (form: Form) => mirrored(form);
  const body = blend(
    0.05,
    coil([
      [0, -0.12, -0.86, 0.13],
      [0, -0.2, -0.5, 0.225],
      [0, -0.27, 0, 0.235],
      [0, -0.28, 0.4, 0.17],
      [0, -0.18, 0.75, 0.085],
      [0, -0.06, 0.92, 0.045],
    ]),
    limb([0, -0.14, -0.94], [0, -0.17, -1.12], 0.06, 0.042),
    ball([0, -0.05, -0.86], 0.105),
    limb([0, -0.12, 0.42], [0, 0.14, 0.58], 0.07, 0.015),
    mirroredFin(limb([0.16, -0.34, -0.42], [0.4, -0.52, -0.24], 0.06, 0.02)),
    mirroredFin(limb([0.02, -0.06, 0.9], [0.28, 0.0, 1.04], 0.05, 0.018)),
  );
  part.add(
    'gloss',
    sculpt(body, [-0.5, -0.62, -1.24], [0.5, 0.24, 1.14], cell, (x, y, z) =>
      y < -0.33 + 0.1 * z ** 2 && Math.abs(x) < 0.2 && z < 0.6 ? coat.belly : coat.body,
    ),
  );
  seatOn(part, coat.saddle, cell);
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', blob(1), {
      at: [side * 0.115, -0.08, -0.93],
      size: [0.016, 0.026, 0.026],
      colour: '#17120e',
    });
    part.add('gloss', blob(1), {
      at: [side * 0.124, -0.072, -0.938],
      size: 0.008,
      colour: SEA.foam,
    });
    // A smile.
    part.add(
      'gloss',
      tube(
        [
          [side * 0.02, -0.17, -1.16],
          [side * 0.05, -0.17, -1.04],
          [side * 0.105, -0.13, -0.95],
        ],
        0.007,
        1,
      ),
      { colour: SEA.deep },
    );
  }
  // A garland of shells.
  for (let index = 0; index < 9; index++) {
    const angle = (index / 8 - 0.5) * 3.6;
    const at: [number, number, number] = [
      Math.sin(angle) * 0.215,
      -0.17 + Math.cos(angle) * 0.215,
      -0.6,
    ];
    part.add('gloss', blob(1), {
      at,
      size: index % 2 ? 0.035 : 0.05,
      colour: index % 2 ? SEA.pearl : coat.fin,
    });
  }
  part.add('gold', new TorusGeometry(0.243, 0.018, 6, 26), {
    at: [0, -0.26, -0.24],
    colour: PAINT.gold,
  });
  part.add('gold', new TorusGeometry(0.225, 0.018, 6, 26), {
    at: [0, -0.275, 0.24],
    colour: PAINT.gold,
  });
  tack(part, coat.saddle, [0, -0.12, -1.0], detail);
  return part;
}

function pole(detail: Detail): Part {
  const part = new Part();
  // Long enough to stay in both the deck and the roof at the top and bottom of its travel.
  part.add('gold', twistedPole(5, 0.03, detail), { at: [0, 0.75, 0], colour: PAINT.brass });
  if (detail < 2) {
    part.add('gloss', blob(detail, 12), { at: [0, 0.62, 0], size: 0.07, colour: SEA.pearl });
    for (const y of [0.34, 1.24, 1.4])
      part.add('gold', new TorusGeometry(0.045, 0.014, 6, 14), {
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.gold,
      });
  }
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    lathe(
      [
        [0, 0.02],
        [6.5, 0.02],
        [6.5, 0.15],
        [6.42, 0.2],
        [5.98, 0.2],
        [5.98, 0.34],
        [5.9, 0.36],
        [5.84, 0.2],
      ],
      pick(detail, 72, 36, 16),
    ),
    { colour: SEA.sand },
  );
  part.add('metal', new CylinderGeometry(5.55, 5.55, 0.12, pick(detail, 48, 24, 12)), {
    at: [0, 0.2, 0],
    colour: '#20414a',
  });
  surroundings(part, { halfWidth: 7.2, halfDepth: 7.2, entrance: -3, exit: 3, until: 5.6 }, detail);

  // A reef in each corner.
  for (const [x, z] of [
    [-6.1, -6.1],
    [6.1, -6.1],
    [6.1, 6.1],
    [-6.1, 6.1],
  ] as const) {
    part.add('matte', blob(detail, 20), {
      at: [x, 0.02, z],
      size: [1.0, 0.16, 1.0],
      colour: SEA.sand,
    });
    for (let index = 0; index < 4; index++) {
      const [dx, , dz] = polar(index * 1.7 + x, 0.5, 0);
      part.add('matte', blob(detail, 10), {
        at: [x + dx, 0.16, z + dz],
        size: [0.26 + random() * 0.14, 0.2 + random() * 0.16, 0.26],
        turn: [0, random() * 3, 0.2],
        colour: SEA.rock,
        vary: 0.16,
      });
    }
    coral(part, [x, 0.1, z], 2.1, x < 0 === z < 0 ? SEA.coral : '#e0668a', detail, 3);
    coral(part, [x + 0.45, 0.1, z - 0.35], 1.4, PAINT.yellow, detail);
    for (let index = 0; index < pick(detail, 7, 4, 2); index++) {
      const [dx, , dz] = polar(index * 0.9, 0.72, 0);
      weed(
        part,
        [x + dx, 0.05, z + dz],
        0.7 + random() * 0.7,
        index % 2 ? '#3f9a5f' : '#58b06a',
        detail,
      );
    }
    if (detail < 2)
      scallop(part, detail, {
        at: [x - Math.sign(x) * 0.7, 0.16, z - Math.sign(z) * 0.7],
        turn: [-0.5, x < 0 ? 0.8 : -0.8, 0],
        size: 0.42,
        colour: SEA.shell,
      });
  }
  // The name, on a shell between the two arches.
  part.add('gloss', rounded([3.5, 0.62, 0.1], 0.05, detail), {
    at: [0, 1.42, 7.2],
    colour: SEA.deep,
  });
  lettering(part, 'SEA HORSES', { at: [0, 1.42, 7.27], height: 0.32, colour: PAINT.gold }, detail);
  if (detail < 2) {
    for (const y of [1.1, 1.74])
      part.add('gold', rounded([3.6, 0.06, 0.15], 0.02, 1), {
        at: [0, y, 7.2],
        colour: PAINT.gold,
      });
    for (const side of [-1, 1]) {
      scallop(part, detail, {
        at: [side * 1.72, 1.42, 7.24],
        turn: [0, 0, -side * 1.4],
        size: 0.42,
        colour: SEA.shell,
      });
      finial(part, [side * 1.0, 1.75, 7.2], 0.12, detail);
    }
    scallop(part, detail, { at: [0, 1.7, 7.2], size: 0.5, colour: SEA.pearl });
  }
  return part;
}

const SEA_COATS: readonly Coat[] = [
  { body: '#e8703a', belly: '#f7cf8d', fin: '#f2b632', saddle: SEA.deep },
  { body: '#2f9d94', belly: '#cdeedd', fin: '#f08a7a', saddle: '#8c2f5a' },
  { body: '#e3a32c', belly: '#fbe9bd', fin: '#d9534a', saddle: SEA.water },
];
const DOLPHINS: readonly Coat[] = [
  { body: '#5d86a8', belly: '#eef3f0', fin: SEA.coral, saddle: '#c23b3b' },
  { body: '#7f9fae', belly: '#fbf2e4', fin: PAINT.yellow, saddle: '#1f7f86' },
];

export default {
  build: (detail) => ({
    static: base(detail),
    deck: deck(detail),
    'mount-0': seaHorse(SEA_COATS[0] as Coat, detail),
    'mount-1': seaHorse(SEA_COATS[1] as Coat, detail),
    'mount-2': seaHorse(SEA_COATS[2] as Coat, detail),
    'mount-3': dolphin(DOLPHINS[0] as Coat, detail),
    'mount-4': dolphin(DOLPHINS[1] as Coat, detail),
    pole: pole(detail),
  }),
  shading: 0.55,
} satisfies ModelSource;
