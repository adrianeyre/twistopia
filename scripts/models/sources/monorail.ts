import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import monorail from '../../../src/simulation/content/rides/monorail.json' with { type: 'json' };
import { circle, cutout, hoop, polygon, soft } from '../kit/buildings.ts';
import {
  PAINT,
  archway,
  bar,
  bulb,
  finial,
  planks,
  railings,
  rounded,
  sheet,
  steps,
  tube,
} from '../kit/fairground.ts';
import { bush } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { frontFence } from '../kit/rustic.ts';

type Point = [number, number, number];

const [RED, CREAM, TEAL, DARK] = [monorail.colour, '#f6eedb', '#2b8c94', '#2c3238'];
const [WAY_IN, WAY_OUT] = [-4.5, 4.5];
const LINE = -3;
const BEAM_TOP = monorail.motion.track.station;
const DECK = BEAM_TOP + 0.27;
const LONG = 4.4;
/** Heights above the beam: the bottom of the skirt, the bottom of the windows, and their top. */
const [SKIRT, BELT, HEAD] = [-0.72, 1.0, 1.98];

type Kind = 'nose' | 'middle' | 'tail';

/**
 * One car. The train is the same at both ends, so the last car is the first one turned round, but
 * its seats still face the way it goes.
 */
function car(kind: Kind, detail: Detail): Part {
  const shell = new Part();
  const isEnd = kind !== 'middle';
  const rows = pick(detail, isEnd ? 26 : 8, isEnd ? 13 : 4, isEnd ? 6 : 1);
  const half = LONG / 2;
  /** How far into the pointed nose a place is, from 0 to 1. */
  const nose = (z: number) => (isEnd ? Math.min(1, Math.max(0, (-z - 0.55) / (half - 0.55))) : 0);
  const width = (z: number) => 1.1 * Math.sqrt(Math.max(0, 1 - (nose(z) * 0.985) ** 2.6));
  const belt = (z: number) => BELT - 0.42 * nose(z) ** 2.2;
  const bottom = (z: number) => SKIRT + 0.42 * nose(z) ** 2;
  /** A point on one side, from the bottom of the skirt at 0 to the window at 1. */
  const side = (hand: number, share: number, z: number, out = 0): Point => {
    const y = bottom(z) + (belt(z) - bottom(z)) * share;
    // Full in the middle, and tucked in towards the bottom.
    const full =
      share < 0.55
        ? 0.86 + 0.14 * Math.sin((share / 0.55) * (Math.PI / 2))
        : 1 - 0.05 * ((share - 0.55) / 0.45) ** 2;
    return [hand * (width(z) * full + out), y, z];
  };
  const zAt = (v: number) => -half + 0.04 + v * (LONG - 0.08);
  const bands = [
    [0, 0.16, DARK],
    [0.16, 0.34, CREAM],
    [0.34, 0.62, RED],
    [0.62, 0.68, PAINT.gold],
    [0.68, 1, CREAM],
  ] as const;
  for (const hand of [-1, 1]) {
    for (const [low, high, colour] of bands) {
      shell.add(
        colour === PAINT.gold ? 'gold' : 'gloss',
        sheet(
          pick(detail, 3, 2, 1),
          rows,
          (u, v) => side(hand, low + (high - low) * u, zAt(v)),
          hand < 0,
        ),
        { colour },
      );
      // The inside of the same wall.
      if (low >= 0.34) {
        shell.add(
          'matte',
          sheet(1, rows, (u, v) => side(hand, low + (high - low) * u, zAt(v), -0.06), hand > 0),
          { colour: '#d9cfb8' },
        );
      }
    }
    // The sill under the windows.
    shell.add(
      'gold',
      sheet(
        1,
        rows,
        (u, v) => {
          const [x, y, z] = side(hand, 1, zAt(v), -0.08 * u);
          return [x, y + 0.004, z];
        },
        hand < 0,
      ),
      { colour: PAINT.gold },
    );
  }
  // The nose is closed with a smooth cap, which also carries the lamps.
  if (isEnd) {
    shell.add(
      'gloss',
      sheet(
        2,
        pick(detail, 6, 3, 1),
        (u, v) => {
          const [x, y, z] = side(1, v, zAt(0));
          return [(u * 2 - 1) * x, y, z - 0.03 * (1 - (u * 2 - 1) ** 2)];
        },
        true,
      ),
      { colour: (_, y) => (y > belt(-half) - 0.3 ? CREAM : RED) },
    );
    shell.add(
      'gloss',
      sheet(
        pick(detail, 10, 6, 3),
        pick(detail, 8, 4, 2),
        (u, v) => {
          const z = -half + 0.04 + v * 1.0;
          const [x, y] = side(1, 1, z);
          return [(u * 2 - 1) * x, y + 0.05 * (1 - (u * 2 - 1) ** 2), z];
        },
        true,
      ),
      { colour: CREAM },
    );
    for (const hand of [-1, 1]) {
      const [x, y, z] = side(hand, 0.8, -half + 0.36);
      shell.add('gold', new SphereGeometry(0.17, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
        at: [x * 0.96, y, z],
        size: [0.9, 0.8, 0.7],
        colour: PAINT.gold,
      });
      shell.add('bulb', new SphereGeometry(0.14, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
        at: [x * 1.0, y, z - 0.055],
        size: [0.9, 0.8, 0.75],
        colour: '#fff3d0',
      });
    }
    // The desk that the driver would have had.
    shell.add('gloss', soft([1.3, 0.2, 0.36], 0.05, detail), {
      at: [0, 0.78, -1.05],
      turn: [0.35, 0, 0],
      colour: DARK,
    });
    if (detail < 2) {
      for (const [index, colour] of [PAINT.red, PAINT.yellow, PAINT.teal, PAINT.cream].entries()) {
        shell.add('bulb', new SphereGeometry(0.03, 8, 6), {
          at: [-0.42 + index * 0.28, 0.87, -0.97],
          colour,
        });
      }
    }
  }
  // The ends of the car are open frames, joined to the next car by a dark gangway.
  for (const z of isEnd ? [half - 0.05] : [-half + 0.05, half - 0.05]) {
    for (const hand of [-1, 1]) {
      shell.add('gloss', soft([0.36, 1.0, 0.07], 0.02, detail), {
        at: [hand * 0.86, 0.52, z],
        colour: CREAM,
      });
    }
    shell.add('matte', soft([1.5, 0.12, 0.16], 0.03, detail), { at: [0, 0.2, z], colour: DARK });
    shell.add('matte', soft([0.24, 0.5, 0.12], 0.03, detail), {
      at: [0.72, -0.2, z],
      colour: DARK,
    });
    shell.add('matte', soft([0.24, 0.5, 0.12], 0.03, detail), {
      at: [-0.72, -0.2, z],
      colour: DARK,
    });
  }
  shell.add('matte', soft([1.98, 0.1, isEnd ? 3.3 : LONG - 0.1], 0.02, detail), {
    at: [0, 0.22, isEnd ? 0.5 : 0],
    colour: '#7d868d',
  });
  // Folded rubber closes the gap to the next car.
  for (const z of isEnd ? [half + 0.06] : [-half - 0.06, half + 0.06]) {
    for (const hand of [-1, 1]) {
      shell.add('matte', soft([0.08, 1.2, 0.16], 0.02, detail), {
        at: [hand * 0.94, 0.34, z],
        colour: DARK,
      });
    }
  }
  // Wheels that grip both sides of the beam, under the skirt.
  for (const z of [-1.2, 1.2]) {
    for (const hand of [-1, 1]) {
      shell.add('matte', new CylinderGeometry(0.22, 0.22, 0.16, pick(detail, 16, 9, 6)), {
        at: [hand * 0.56, -0.42, z],
        colour: '#25282b',
      });
    }
    shell.add('matte', soft([0.9, 0.14, 0.7], 0.03, detail), { at: [0, 0.1, z], colour: DARK });
  }

  // The roof: a smooth shell that comes down over the windscreen.
  const front = isEnd ? -1.42 : -half + 0.02;
  const back = half - 0.02;
  const roof =
    (lift: number) =>
    (u: number, v: number): Point => {
      const z = front + v * (back - front);
      const dip = isEnd ? Math.max(0, (-z - 0.2) / 1.22) : 0;
      const across = u * 2 - 1;
      const wide = 1.08 * (1 - 0.2 * dip ** 2) + (lift ? 0 : -0.03);
      return [
        across * wide,
        HEAD - 0.2 * dip ** 2 + (0.3 - 0.08 * dip) * (1 - Math.abs(across) ** 2.8) + lift,
        z,
      ];
    };
  const along = pick(detail, 14, 7, 3);
  for (const [low, high, colour] of [
    [0, 0.36, CREAM],
    [0.36, 0.41, PAINT.gold],
    [0.41, 0.59, RED],
    [0.59, 0.64, PAINT.gold],
    [0.64, 1, CREAM],
  ] as const) {
    const wide = high - low;
    const columns = wide > 0.1 ? pick(detail, 6, 3, 2) : 1;
    shell.add(
      'gloss',
      sheet(columns, along, (u, v) => roof(0.05)(low + wide * u, v), true),
      { colour },
    );
  }
  shell.add('matte', sheet(pick(detail, 12, 6, 3), along, roof(0)), { colour: '#efe6d0' });
  for (const hand of [-1, 1]) {
    const edge = Array.from({ length: 9 }, (_, index) => {
      const [x, y, z] = roof(0.02)(hand > 0 ? 1 : 0, index / 8);
      return [x, y, z] as Point;
    });
    shell.add('gold', tube(edge, 0.035, detail), { colour: PAINT.gold });
    if (detail < 2) {
      for (const [index, [x, y, z]] of edge.entries())
        if (index % 2) bulb(shell, [x + hand * 0.03, y, z], 0.03, detail);
    }
  }
  for (const end of isEnd ? [0, 1] : [0, 1]) {
    const edge = Array.from({ length: 9 }, (_, index) => roof(0.02)(index / 8, end));
    shell.add('gold', tube(edge, 0.035, detail), { colour: PAINT.gold });
  }
  // Pillars between open windows, so that riders feel the breeze and see everything.
  const pillars = isEnd ? [-0.55, 0.6, 2.1] : [-2.1, -0.98, 0, 0.95, 2.1];
  for (const z of pillars) {
    for (const hand of [-1, 1]) {
      const [x, y] = side(hand, 1, z);
      bar(shell, 'gloss', [x * 0.985, y, z], [hand * 1.03, HEAD + 0.02, z], 0.04, CREAM, detail);
    }
  }
  if (isEnd) {
    for (const hand of [-1, 1]) {
      const [x, y, z] = side(hand, 1, -1.55);
      bar(
        shell,
        'gloss',
        [x * 0.93, y, z],
        [hand * 0.84, HEAD - 0.18, front + 0.03],
        0.035,
        CREAM,
        detail,
      );
    }
  }
  if (detail < 2) {
    // Round badges on both sides.
    for (const hand of [-1, 1]) {
      const [x, y, z] = side(hand, 0.48, isEnd ? 0.9 : 0, 0.012);
      const turn: Point = [0, (hand * Math.PI) / 2, 0];
      shell.add('gold', cutout(circle(0, 0, 0.23), 0.02, detail), {
        at: [x, y, z],
        turn,
        colour: PAINT.gold,
      });
      shell.add('gloss', cutout(circle(0, 0, 0.195), 0.028, detail), {
        at: [x, y, z],
        turn,
        colour: TEAL,
      });
      shell.add(
        'gloss',
        cutout(
          polygon([
            [-0.15, -0.05],
            [0.02, -0.05],
            [0.02, -0.12],
            [0.16, 0],
            [0.02, 0.12],
            [0.02, 0.05],
            [-0.15, 0.05],
          ]),
          0.034,
          detail,
        ),
        {
          at: [x, y, z],
          turn: [0, turn[1], hand > 0 === (kind !== 'tail') ? 0 : Math.PI],
          colour: PAINT.white,
        },
      );
    }
  }

  const part = new Part();
  part.join(shell, kind === 'tail' ? { turn: [0, Math.PI, 0] } : {});
  const number = { nose: 0, middle: 1, tail: 2 }[kind];
  for (const { x, y, z } of monorail.motion.seats.filter((seat) => seat.car === number)) {
    part.add('gloss', soft([0.4, 0.1, 0.42], 0.04, detail), {
      at: [x, y - 0.05, z + 0.02],
      colour: TEAL,
    });
    part.add('gloss', soft([0.4, 0.54, 0.09], 0.04, detail), {
      at: [x, y + 0.29, z + 0.26],
      turn: [0.13, 0, 0],
      colour: TEAL,
    });
    part.add('metal', soft([0.12, 0.42, 0.26], 0.02, detail), {
      at: [x, y - 0.28, z + 0.05],
      colour: '#9aa3ab',
    });
    if (detail < 2)
      part.add('gloss', soft([0.3, 0.14, 0.1], 0.04, detail), {
        at: [x, y + 0.55, z + 0.3],
        turn: [0.13, 0, 0],
        colour: CREAM,
      });
  }
  return part;
}

/** A roof like a wing, white above and striped below, that sweeps up over the train. */
function wing(part: Part, detail: Detail): void {
  const [left, right] = [-8.2, 8.2];
  const shape =
    (lift: number) =>
    (u: number, v: number): Point => {
      const x = left + (right - left) * u;
      const across = (x / right) ** 2;
      const z = 1.5 - v * 5.7 * (1 - across * 0.1);
      // Low over the steps, and high at both ends and over the train.
      return [x, 7.05 + 0.55 * across + 0.62 * v ** 1.7 + lift - 0.12 * Math.sin(v * Math.PI), z];
    };
  const [columns, rows] = [pick(detail, 34, 17, 7), pick(detail, 12, 6, 3)];
  part.add('gloss', sheet(columns, rows, shape(0.16)), {
    // Far away there are too few corners for a narrow stripe, which would spread over the roof.
    colour: (_, __, z) => (rows > 3 && (z < -3.85 || z > 1.2) ? RED : CREAM),
  });
  part.add('gloss', sheet(columns, rows, shape(0), true), { colour: '#f3ead4' });
  // A thick edge in gold, with bulbs all the way round.
  const loop: Point[] = [
    ...Array.from({ length: 12 }, (_, index) => shape(0.08)(index / 12, 0)),
    ...Array.from({ length: 6 }, (_, index) => shape(0.08)(1, index / 6)),
    ...Array.from({ length: 12 }, (_, index) => shape(0.08)(1 - index / 12, 1)),
    ...Array.from({ length: 6 }, (_, index) => shape(0.08)(0, 1 - index / 6)),
  ];
  part.add('gold', tube(loop, 0.1, detail, true), { colour: PAINT.gold });
  for (let index = 0; index <= 32; index++) {
    for (const v of [0, 1]) {
      const [x, y, z] = shape(0.04)(index / 32, v);
      bulb(part, [x, y, z + (v ? -0.1 : 0.1)], 0.055, detail);
    }
  }
  // Glowing strips under the roof.
  for (const v of [0.25, 0.5]) {
    const line = Array.from({ length: 9 }, (_, index) => shape(-0.05)(0.08 + index * 0.105, v));
    part.add('bulb', tube(line, 0.035, detail), { colour: '#fff0cf' });
  }
  // Three pairs of tapering legs that lean like a V.
  for (const x of [-5.6, 0, 5.6]) {
    for (const lean of [-1, 1]) {
      const foot: Point = [x, DECK, 0.15];
      const [tx, ty, tz] = shape(0)((x + lean * 1.5 - left) / (right - left), 0.36);
      const steps_ = pick(detail, 8, 4, 2);
      const sides = pick(detail, 14, 8, 5);
      part.add(
        'gloss',
        sheet(sides, steps_, (u, v) => {
          const turn = u * Math.PI * 2;
          const size = 0.1 + 0.11 * v ** 1.5;
          return [
            foot[0] + (tx - foot[0]) * v + Math.cos(turn) * size,
            foot[1] + (ty - foot[1]) * v,
            foot[2] + (tz - foot[2]) * v + Math.sin(turn) * size,
          ];
        }),
        { colour: CREAM },
      );
    }
    part.add('gold', new CylinderGeometry(0.3, 0.36, 0.14, pick(detail, 20, 10, 7)), {
      at: [x, DECK + 0.07, 0.15],
      colour: PAINT.gold,
    });
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  const [left, right, near, far] = [-8, 8, LINE + 1.24, 0.75];
  part.add('matte', rounded([17.6, 0.14, 8.6], 0.05, detail), {
    at: [0, 0.03, 0],
    colour: '#c9c2b2',
  });
  // The platform: a pale deck with a coloured edge, on fat round columns.
  planks(part, [0, DECK, (near + far) / 2], [right - left, far - near], '#d8c4a0', detail);
  part.add('gloss', rounded([right - left + 0.1, 0.42, far - near - 0.02], 0.08, detail), {
    at: [0, DECK - 0.3, (near + far) / 2],
    colour: CREAM,
  });
  part.add('gloss', soft([right - left + 0.14, 0.12, far - near + 0.02], 0.03, detail), {
    at: [0, DECK - 0.27, (near + far) / 2],
    colour: RED,
  });
  part.box('gloss', [right - left - 0.4, 0.02, 0.12], {
    at: [0, DECK + 0.01, near + 0.2],
    colour: PAINT.yellow,
  });
  for (const x of [-6.6, -2.2, 2.2, 6.6]) {
    part.add('gloss', new CylinderGeometry(0.3, 0.38, DECK - 0.4, pick(detail, 22, 12, 7)), {
      at: [x, (DECK - 0.4) / 2, -0.4],
      colour: CREAM,
    });
    part.add('gloss', new CylinderGeometry(0.7, 0.32, 0.55, pick(detail, 22, 12, 7)), {
      at: [x, DECK - 0.7, -0.4],
      colour: CREAM,
    });
    for (const y of [0.35, 0.55]) {
      part.add(
        'gold',
        new TorusGeometry(0.385, 0.03, pick(detail, 7, 5, 3), pick(detail, 24, 12, 7)),
        { at: [x, y, -0.4], turn: [Math.PI / 2, 0, 0], colour: PAINT.gold },
      );
    }
    if (detail < 2) {
      part.add('bulb', new TorusGeometry(0.36, 0.035, 6, 24), {
        at: [x, DECK - 1.0, -0.4],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.bulb,
      });
    }
  }
  const rail = detail === 0 ? 0 : detail;
  for (const x of [WAY_IN, WAY_OUT]) {
    steps(part, { x, front: 4.05, back: far, width: 1.6, top: DECK }, '#cdb48c', detail);
    for (const side of [-0.85, 0.85]) {
      // A solid side in the colours of the train, with a handrail.
      const cheek = polygon([
        [4.1, 0],
        [4.1, 0.22],
        [far, DECK + 0.1],
        [far, DECK - 0.5],
        [3.4, 0],
      ]);
      part.add('gloss', cutout(cheek, 0.07, detail), {
        at: [x + side + 0.035, 0, 0],
        turn: [0, -Math.PI / 2, 0],
        colour: TEAL,
      });
      railings(
        part,
        [
          [
            [x + side, DECK + 0.05, far],
            [x + side, 0.15, 4.05],
          ],
        ],
        rail === 0 ? 1 : 2,
      );
    }
  }
  railings(
    part,
    [
      [
        [left, DECK, near + 0.2],
        [left, DECK, far],
        [WAY_IN - 0.85, DECK, far],
      ],
      [
        [WAY_IN + 0.85, DECK, far],
        [WAY_OUT - 0.85, DECK, far],
      ],
      [
        [WAY_OUT + 0.85, DECK, far],
        [right, DECK, far],
        [right, DECK, near + 0.2],
      ],
    ],
    detail,
  );
  wing(part, detail);

  // The sign: a tall fin with three hoops, between the two flights of steps.
  part.add(
    'gloss',
    cutout(
      polygon([
        [-0.55, 0],
        [0.75, 0],
        [0.45, 6.2],
        [-0.05, 6.55],
      ]),
      0.3,
      detail,
    ),
    { at: [0, 0, 1.75], colour: RED },
  );
  part.add(
    'gold',
    cutout(
      polygon([
        [-0.62, 0],
        [-0.52, 0],
        [-0.02, 6.62],
        [-0.12, 6.6],
      ]),
      0.36,
      detail,
    ),
    { at: [0, 0, 1.72], colour: PAINT.gold },
  );
  finial(part, [0.05, 6.45, 1.9], 0.24, detail);
  for (const [index, y] of [4.95, 3.75, 2.55].entries()) {
    const size = 0.5 + index * 0.05;
    part.add('gold', cutout(hoop(0, 0, size, size - 0.08), 0.42, detail), {
      at: [0.13, y, 1.7],
      colour: PAINT.gold,
    });
    part.add('bulb', cutout(circle(0, 0, size - 0.08), 0.36, detail), {
      at: [0.13, y, 1.73],
      colour: '#ffe9b0',
    });
    if (detail === 2) continue;
    // A little train in the first, a cloud in the next and an arrow in the last.
    const own = new Part();
    if (index === 0) {
      own.add('gloss', soft([0.56, 0.2, 0.03], 0.012, detail), { at: [0, 0.02, 0], colour: RED });
      own.add('gloss', soft([0.42, 0.07, 0.04], 0.01, detail), {
        at: [-0.02, 0.05, 0.005],
        colour: CREAM,
      });
      own.add('gloss', soft([0.72, 0.06, 0.03], 0.01, detail), { at: [0, -0.13, 0], colour: DARK });
    } else if (index === 1) {
      for (const [dx, dy, r] of [
        [-0.18, 0, 0.13],
        [0, 0.08, 0.17],
        [0.2, 0, 0.14],
      ] as const) {
        own.add('gloss', new CylinderGeometry(r, r, 0.03, 20), {
          at: [dx, dy, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: TEAL,
        });
      }
      own.add('gloss', soft([0.44, 0.14, 0.03], 0.012, detail), {
        at: [0, -0.06, 0],
        colour: TEAL,
      });
    } else {
      own.add(
        'gloss',
        cutout(
          polygon([
            [-0.1, -0.3],
            [0.1, -0.3],
            [0.1, 0.02],
            [0.26, 0.02],
            [0, 0.34],
            [-0.26, 0.02],
            [-0.1, 0.02],
          ]),
          0.03,
          detail,
        ),
        { colour: RED },
      );
    }
    part.join(own, { at: [0.13, y, 2.1] });
  }
  // Round planters at the foot of the steps, and lamps on the platform.
  for (const x of [-6.9, -2.3, 2.3, 6.9]) {
    part.add('gloss', new CylinderGeometry(0.62, 0.48, 0.5, pick(detail, 26, 14, 8)), {
      at: [x, 0.33, 2.9],
      colour: CREAM,
    });
    part.add(
      'gold',
      new TorusGeometry(0.61, 0.04, pick(detail, 8, 5, 3), pick(detail, 26, 14, 8)),
      { at: [x, 0.56, 2.9], turn: [Math.PI / 2, 0, 0], colour: PAINT.gold },
    );
    bush(part, [x, 0.52, 2.9], 0.5, detail, undefined, Math.abs(x) > 4 ? '#e4574a' : '#f2b632');
  }
  for (const x of [-3, 3]) {
    // Benches like slices of an orange.
    part.add('gloss', rounded([1.7, 0.12, 0.44], 0.05, detail), {
      at: [x, DECK + 0.45, 0.35],
      colour: TEAL,
    });
    for (const dx of [-0.6, 0.6])
      part.add('gold', soft([0.08, 0.42, 0.36], 0.02, detail), {
        at: [x + dx, DECK + 0.2, 0.35],
        colour: PAINT.gold,
      });
  }
  frontFence(part, 8.7, [-3.9, 4.3], [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, 4.3], true, detail);
  archway(part, [WAY_OUT, 0, 4.3], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: station(detail),
    nose: car('nose', detail),
    middle: car('middle', detail),
    tail: car('tail', detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
