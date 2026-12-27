import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, planks, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  hoopAt,
  put,
  round,
  shadedApart,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { blend, carve, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { bench, cloud, inlay, platform, puffs, tubeArm } from '../kit/spinners.ts';

/** As in the Ride's definition: the floor, the hinges, and the length of an arm. */
const FLOOR = 0.3;
const HUB = { radius: 1.6, height: 2.7 };
const ARM = 5;

const SEA = '#2f86b8';
const FOAM = '#f4fbff';
const PALE = '#a9dcee';
const SKY = '#8fcbe8';
const WICKER = '#c99a58';
const RED = '#d6493c';

interface Coat {
  readonly back: string;
  readonly belly: string;
  readonly mark: string;
  readonly cloth: string;
  /** Freckles, stars or small clouds on its back. */
  readonly pattern: 'freckles' | 'stars' | 'clouds';
}

/** A jet of water as tall as a tree, with a rowing boat that got the surprise of its life on top. */
function spout(part: Part, detail: Detail): void {
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'gloss',
    lathe(
      [
        [2.75, FLOOR],
        [2.72, FLOOR + 0.35],
        [2.55, FLOOR + 0.42],
        [2.4, FLOOR + 0.3],
        [1.0, FLOOR + 0.3],
      ],
      sides,
    ),
    { colour: '#e9e2cf' },
  );
  hoopAt(part, 'gold', 2.64, 0.05, FLOOR + 0.42, PAINT.gold, detail);
  bulbRing(part, 2.8, FLOOR + 0.22, 30, 0.05, detail);
  inlay(part, 'water', { inner: 0.9, outer: 2.42, y: FLOOR + 0.34, colour: SEA, rows: 3 }, detail);
  // A steel shaft carries the arms, dressed as falling water above and below them.
  part.add('metal', new CylinderGeometry(1.0, 1.05, 3.4, sides), {
    at: [0, 2.0, 0],
    colour: '#5f8ea6',
  });
  const jets = pick(detail, 14, 10, 6);
  around(jets, (angle, index) => {
    const lean = 1.15;
    const width = (up: number) =>
      1.02 -
      0.42 * Math.sin(Math.min(1, up * 1.15) * Math.PI * 0.5) +
      0.75 * Math.max(0, up - 0.72) ** 1.4 * 4;
    const path = Array.from({ length: 9 }, (_, step): Point => {
      const up = step / 8;
      return round(angle + up * lean * 2, width(up), 3.35 + up * 5.0);
    });
    part.add(
      'gloss',
      sweep({
        path,
        rows: pick(detail, 26, 14, 6),
        sides: pick(detail, 10, 6, 4),
        radius: (along) =>
          (0.27 - 0.1 * Math.sin(along * Math.PI)) * (index % 2 ? 1 : 0.86) * (14 / jets) ** 0.5,
      }),
      { colour: [SEA, PALE, '#4aa5cf', FOAM][index % 4] as string },
    );
  });
  part.add(
    'gloss',
    lathe(
      [
        [0.95, 3.2],
        [0.66, 5.2],
        [0.55, 7.0],
        [1.1, 8.2],
        [0, 8.35],
      ],
      sides,
    ),
    { colour: SEA },
  );
  hoopAt(part, 'gold', 1.32, 0.09, 3.3, PAINT.gold, detail);
  // Foam at the foot of the jet, and where it breaks at the top.
  around(pick(detail, 13, 9, 6), (angle, index) => {
    const size = 0.24 + 0.1 * Math.sin(index * 2.6);
    puffs(part, round(angle, 1.22, FLOOR + 0.42), [[0, 0, 0, size]], FOAM, detail);
  });
  around(pick(detail, 14, 12, 8), (angle, index) => {
    const size = 0.42 + 0.13 * Math.sin(index * 2.3);
    puffs(
      part,
      round(angle, 1.72, 8.35),
      [
        [0, 0.06 * Math.sin(index * 4), 0, size],
        [Math.sin(angle) * 0.42, 0.16, Math.cos(angle) * 0.42, size * 0.5],
        [Math.sin(angle) * 0.62, -0.14, Math.cos(angle) * 0.62, size * 0.3],
      ],
      index % 3 ? FOAM : PALE,
      detail,
    );
    // Drops that fall away from the edge on thin arcs of water.
    if (detail === 2 || index % 2) return;
    const drop = [
      round(angle, 1.9, 8.5),
      round(angle, 2.35, 8.72),
      round(angle, 2.62, 8.45),
      round(angle, 2.72, 7.95),
    ];
    part.add('gloss', tube(drop, 0.05, detail), { colour: PALE });
    part.add('gloss', new SphereGeometry(0.12, 12, 8), {
      at: round(angle, 2.73, 7.88),
      size: [1, 1.4, 1],
      colour: '#4aa5cf',
    });
  });
  puffs(
    part,
    [0, 8.6, 0],
    [
      [0, 0, 0, 1.15],
      [0.8, 0.05, 0.6, 0.62],
      [-0.75, 0.05, -0.62, 0.66],
      [-0.7, 0, 0.75, 0.56],
      [0.72, 0, -0.75, 0.58],
    ],
    FOAM,
    detail,
  );
  part.join(boat(detail), { at: [0.05, 9.42, 0], turn: [0.1, 0.7, 0.16], size: 1.05 });
}

/** A rowing boat with a sailor's cat at the bow, which points along -Z. */
function boat(detail: Detail): Part {
  const part = new Part();
  const hull = (colour: string, from: number, to: number, grow: number, inside: boolean) => {
    for (const side of [-1, 1]) {
      part.add(
        'cloth',
        sheet(pick(detail, 20, 10, 5), pick(detail, 5, 3, 1), (u, v) => {
          const along = u * 2 - 1;
          const up = from + (to - from) * v;
          const beam = (1 - Math.abs(along) ** 2.6) * (0.2 + 0.36 * up ** 0.6) * grow;
          return [
            side * beam,
            up * 0.52 + 0.14 * along * along - (inside ? -0.02 : 0),
            along * 1.15 * grow,
          ];
        }),
        { colour },
      );
    }
  };
  hull(RED, 0, 0.72, 1, false);
  hull('#f7f2e4', 0.72, 1, 1, false);
  hull('#b98a52', 0.05, 1, 0.93, true);
  part.add('wood', soft([0.8, 0.05, 0.24], 0.02, detail), {
    at: [0, 0.36, 0.3],
    colour: '#b98a52',
  });
  part.add('wood', soft([0.72, 0.05, 0.22], 0.02, detail), {
    at: [0, 0.36, -0.4],
    colour: '#b98a52',
  });
  part.add('wood', soft([0.36, 0.05, 1.7], 0.02, detail), { at: [0, 0.08, 0], colour: '#a4763f' });
  for (const side of [-1, 1]) {
    bar(part, 'wood', [side * 0.35, 0.52, 0.1], [side * 1.25, 0.2, 0.32], 0.028, '#d9b578', detail);
    part.add('wood', soft([0.4, 0.03, 0.17], 0.012, detail), {
      at: [side * 1.36, 0.16, 0.35],
      turn: [0, side * -0.24, side * -0.34],
      colour: '#d9b578',
    });
  }
  // The cat holds up a small telescope.
  const fur = '#e39a45';
  const form = blend(
    0.07,
    egg([0, 0.62, -0.4], [0.17, 0.26, 0.17]),
    egg([0, 0.98, -0.45], [0.18, 0.16, 0.16]),
    limb([0.1, 1.07, -0.44], [0.13, 1.19, -0.43], 0.06, 0.015),
    limb([-0.1, 1.07, -0.44], [-0.13, 1.19, -0.43], 0.06, 0.015),
    limb([0.12, 0.72, -0.48], [0.1, 0.88, -0.68], 0.05, 0.045),
    limb([-0.13, 0.72, -0.44], [-0.2, 0.5, -0.5], 0.05, 0.05),
    limb([0, 0.42, -0.26], [0.16, 0.5, 0.02], 0.045, 0.04),
    limb([0.16, 0.5, 0.02], [0.2, 0.8, 0.06], 0.04, 0.035),
  );
  part.add(
    'skin',
    sculpt(
      form,
      [-0.4, 0.3, -0.85],
      [0.4, 1.28, 0.25],
      pick(detail, 0.046, 0.07, 0.16),
      (x, y, z) =>
        z < -0.54 && y < 0.97 && Math.abs(x) < 0.1
          ? '#fbeedd'
          : Math.sin(y * 34 + x * 5) > 0.55
            ? '#c4772c'
            : fur,
    ),
  );
  part.add(
    'cloth',
    lathe(
      [
        [0.17, 0],
        [0.18, 0.04],
        [0.12, 0.13],
        [0, 0.15],
      ],
      pick(detail, 18, 10, 6),
    ),
    { at: [0, 1.08, -0.44], colour: '#f7f2e4' },
  );
  if (detail === 2) return part;
  for (const side of [-1, 1])
    part.add('gloss', new SphereGeometry(0.026, 8, 6), {
      at: [side * 0.075, 1.0, -0.595],
      colour: '#22201f',
    });
  bar(part, 'gold', [0.075, 0.98, -0.6], [0.09, 1.02, -0.95], 0.038, PAINT.gold, detail);
  part.add('gold', new CylinderGeometry(0.055, 0.045, 0.1, 14), {
    at: [0.09, 1.025, -0.98],
    turn: [Math.PI / 2 - 0.1, 0, 0],
    colour: PAINT.brass,
  });
  return part;
}

/** A small lighthouse for the corner. */
function lighthouse(part: Part, at: Point, detail: Detail): void {
  const own = new Part();
  const sides = pick(detail, 28, 14, 8);
  const width = (y: number) => 0.62 - y * 0.085;
  for (let band = 0; band < 5; band++) {
    const [low, high] = [0.35 + band * 0.55, 0.35 + (band + 1) * 0.55];
    own.add('gloss', new CylinderGeometry(width(high), width(low), 0.55, sides, 1, true), {
      at: [0, (low + high) / 2, 0],
      colour: band % 2 ? '#f7f2e4' : SEA,
    });
  }
  own.add(
    'matte',
    lathe(
      [
        [0.95, 0],
        [0.85, 0.25],
        [0.62, 0.38],
      ],
      pick(detail, 12, 8, 6),
    ),
    { colour: '#a9a294' },
  );
  own.add('gloss', new CylinderGeometry(0.52, 0.46, 0.12, sides), {
    at: [0, 3.14, 0],
    colour: '#f7f2e4',
  });
  own.add('glow', new CylinderGeometry(0.26, 0.26, 0.5, sides), {
    at: [0, 3.44, 0],
    colour: '#ffe49a',
  });
  own.add(
    'gloss',
    lathe(
      [
        [0.42, 0],
        [0.4, 0.05],
        [0.12, 0.36],
        [0, 0.42],
      ],
      sides,
    ),
    { at: [0, 3.68, 0], colour: RED },
  );
  own.add('gold', new SphereGeometry(0.07, 10, 7), { at: [0, 4.13, 0], colour: PAINT.gold });
  if (detail < 2) {
    hoopAt(own, 'metal', 0.5, 0.02, 3.42, PAINT.white, detail);
    around(8, (angle) => {
      bar(own, 'metal', round(angle, 0.5, 3.18), round(angle, 0.5, 3.42), 0.014, PAINT.white, 2);
      bar(own, 'metal', round(angle, 0.31, 3.2), round(angle, 0.31, 3.7), 0.018, PAINT.iron, 2);
    });
    own.add('wood', soft([0.32, 0.6, 0.06], 0.03, detail), {
      at: [0, 0.64, 0.565],
      turn: [-0.08, 0, 0],
      colour: RED,
    });
  }
  part.join(own, { at, turn: [0, 0.7, 0] });
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 6,
      depth: 6,
      door: 4.5,
      paving: '#e6d6a8',
      edge: '#c9b98c',
      radius: 8.0,
      top: FLOOR,
      side: SEA,
      floor: SKY,
      trim: PAINT.gold,
      bulbs: 84,
    },
    detail,
  );
  // The sky, from pale at the rim to deep near the spout, and small clouds that float in it.
  for (const [inner, outer, colour] of [
    [2.7, 3.9, '#5aa9d6'],
    [3.9, 5.2, '#72b9de'],
  ] as const) {
    part.add(
      'matte',
      sheet(pick(detail, 120, 60, 24), 1, (u, v) => {
        const wave = v === 0 ? Math.sin(u * TURN * 12) * 0.13 : 0;
        return round(u * TURN, v === 0 ? outer + wave : inner, FLOOR + (inner < 3 ? 0.014 : 0.007));
      }),
      { colour },
    );
  }
  around(10, (angle, index) => {
    // Banks of cloud round the rim. They stay well below the whales.
    if (index % 5 === 0) return;
    cloud(part, round(angle, 7.0, FLOOR - 0.08), 1.7 + 0.35 * Math.sin(index * 2), detail, {
      yaw: angle,
    });
  });
  around(5, (angle, index) => {
    cloud(
      part,
      round(angle + 0.35, 4.6 + 0.5 * Math.sin(index * 3), FLOOR - 0.06),
      1.0 + 0.2 * Math.sin(index),
      detail,
      { yaw: angle + 0.6 },
    );
  });
  spout(part, detail);
  lighthouse(part, [-7.6, 0.06, -7.5], detail);
  // A jetty with an anchor and a life-ring.
  const jetty = new Part();
  planks(jetty, [0, 0.24, 0], [2.2, 1.2], '#b98a52', detail);
  for (const [x, z] of [
    [-0.95, -0.45],
    [0.95, -0.45],
    [-0.95, 0.45],
    [0.95, 0.45],
  ] as const)
    bar(jetty, 'wood', [x, 0, z], [x, 0.36, z], 0.08, PAINT.darkOak, detail);
  part.join(jetty, { at: [7.5, 0.05, -7.6], turn: [0, -0.75, 0] });
  const anchor = new Part();
  bar(anchor, 'metal', [0, 0.1, 0], [0, 1.45, 0], 0.07, PAINT.iron, detail);
  bar(anchor, 'metal', [-0.36, 1.2, 0], [0.36, 1.2, 0], 0.05, PAINT.iron, detail);
  anchor.add(
    'metal',
    new TorusGeometry(0.62, 0.075, pick(detail, 9, 6, 4), pick(detail, 26, 14, 8), Math.PI * 0.9),
    { at: [0, 0.72, 0], turn: [0, 0, Math.PI * 1.05], colour: PAINT.iron },
  );
  anchor.add(
    'metal',
    new TorusGeometry(0.15, 0.04, pick(detail, 8, 5, 4), pick(detail, 20, 12, 7)),
    { at: [0, 1.6, 0], colour: PAINT.iron },
  );
  put(part, anchor, [7.5, 0.22, -7.6], -0.75);
  for (const [x, z, spin] of [
    [8.4, 3.9, 0],
    [-8.4, 3.9, 0],
  ] as const) {
    const ring = new Part();
    bar(ring, 'wood', [0, 0, 0], [0, 1.15, 0], 0.07, PAINT.darkOak, detail);
    for (let quarter = 0; quarter < 8; quarter++) {
      ring.add(
        'gloss',
        new TorusGeometry(0.3, 0.09, pick(detail, 10, 6, 4), pick(detail, 5, 3, 2), TURN / 8),
        {
          at: [0, 0.95, 0.13],
          turn: [0, 0, (quarter / 8) * TURN],
          colour: quarter % 2 ? RED : '#f7f2e4',
        },
      );
    }
    put(part, ring, [x, 0.05, z], spin);
  }
  put(part, booth({ wall: SEA, roof: RED, trim: '#f7f2e4' }, detail), [-7.7, 0.02, 7.6], 0.7, 0.85);
  bush(part, [8.05, 0.05, 7.8], 0.75, '#5f9d55', detail, '#f7f2e4');
  bush(part, [-8.2, 0.05, -5.2], 0.6, '#5f9d55', detail, RED);
  return part;
}

function hub(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'gloss',
    lathe(
      [
        [1.06, -0.32],
        [1.32, -0.32],
        [1.4, -0.16],
        [1.4, 0.16],
        [1.32, 0.32],
        [1.06, 0.32],
      ],
      sides,
    ),
    { at: [0, HUB.height, 0], colour: '#f7f2e4' },
  );
  for (const y of [-0.28, 0.28])
    hoopAt(part, 'gold', 1.36, 0.045, HUB.height + y, PAINT.gold, detail);
  around(6, (angle) => {
    for (const side of [-1, 1]) {
      part.add('gold', soft([0.08, 0.46, 0.48], 0.03, detail), {
        at: [
          Math.sin(angle) * 1.52 + Math.cos(angle) * side * 0.29,
          HUB.height,
          Math.cos(angle) * 1.52 - Math.sin(angle) * side * 0.29,
        ],
        turn: [0, angle, 0],
        colour: PAINT.gold,
      });
    }
    if (detail < 2)
      part.add('gold', star(5, 0.2, 0.09, 0.04), {
        at: round(angle + TURN / 12, 1.4, HUB.height),
        turn: [0, angle + TURN / 12, 0],
        colour: PAINT.gold,
      });
  });
  return part;
}

/** A pale arm, with small clouds that hide its joints. */
function arm(detail: Detail): Part {
  const part = new Part();
  tubeArm(
    part,
    { long: ARM, thick: 0.16, colour: '#d8eef7', trim: PAINT.gold, bulbs: pick(detail, 10, 6, 0) },
    detail,
  );
  puffs(
    part,
    [0, -0.03, -ARM + 0.62],
    [
      [0, 0, 0, 0.2],
      [0.11, -0.05, 0.16, 0.14],
      [-0.1, -0.03, -0.17, 0.15],
    ],
    FOAM,
    detail,
  );
  puffs(
    part,
    [0, -0.03, -2.3],
    [
      [0, 0, 0, 0.23],
      [0.09, 0.02, 0.25, 0.17],
      [-0.06, 0, -0.26, 0.17],
    ],
    FOAM,
    detail,
  );
  return part;
}

/** A whale that swims towards -Z, with a basket for four on its back. */
function whale({ back, belly, mark, cloth, pattern }: Coat, detail: Detail): Part {
  const part = new Part();
  const mouth = (z: number) => 0.7 + 0.16 * Math.max(0, -z - 0.9) ** 0.6;
  const form = carve(
    0.05,
    blend(
      0.22,
      egg([0, 0.92, -0.62], [0.86, 0.74, 1.42]),
      egg([0, 0.88, 0.25], [0.72, 0.62, 1.25]),
      limb([0, 0.92, 0.9], [0, 1.05, 1.52], 0.36, 0.19),
    ),
    // A long smile that goes round the front.
    (x, y, z) =>
      Math.max(
        Math.abs(y - mouth(z)) - 0.012,
        z + 0.95,
        -(Math.hypot(x / 0.86, (z + 0.62) / 1.42) - 0.8),
      ),
  );
  part.add(
    'skin',
    sculpt(
      form,
      [-1.0, 0.1, -2.15],
      [1.0, 1.8, 1.8],
      pick(detail, 0.072, 0.12, 0.28),
      (x, y, z) => {
        const line = z < -0.95 ? mouth(z) : 0.7 - 0.05 * (z + 0.95);
        if (y > line) return back;
        // Long pleats under the chin.
        return z < 0.35 && y < line - 0.06 && Math.sin(Math.atan2(x, 1.0 - y) * 19) > 0.72
          ? mark
          : belly;
      },
    ),
  );
  bar(part, 'metal', [0, 0, 0], [0, 0.4, 0], 0.1, PAINT.steel, detail);
  part.add('metal', new CylinderGeometry(0.3, 0.2, 0.12, pick(detail, 20, 11, 6)), {
    at: [0, 0.27, 0],
    colour: PAINT.gold,
  });
  for (const side of [-1, 1]) {
    // A kind eye with an eyelid.
    part.add('gloss', new SphereGeometry(0.12, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
      at: [side * 0.745, 0.99, -1.22],
      size: [0.5, 1, 1],
      turn: [0, side * -0.42, 0],
      colour: '#1d2430',
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.034, 8, 6), {
      at: [side * 0.79, 1.035, -1.27],
      colour: '#ffffff',
    });
    part.add(
      'skin',
      tube(
        [
          [side * 0.76, 1.05, -1.38],
          [side * 0.8, 1.14, -1.23],
          [side * 0.8, 1.06, -1.07],
        ],
        0.032,
        1,
      ),
      { colour: mark },
    );
    part.add('skin', new SphereGeometry(0.1, 12, 8), {
      at: [side * 0.71, 0.76, -1.38],
      size: [0.35, 0.6, 1],
      turn: [0, side * -0.5, 0],
      colour: '#f2a3a0',
    });
  }
  if (detail < 2) {
    // Marks that lie on the back: they sit where the skin is.
    const count = pattern === 'freckles' ? 26 : 12;
    for (let index = 0; index < count; index++) {
      const side = index % 2 ? 1 : -1;
      // Only where the basket and its cloth leave the skin bare.
      const spot = (index * 0.618) % 1;
      const z = spot < 0.6 ? -1.75 + spot * 0.85 : 0.98 + (spot - 0.6) * 0.8;
      const up = 0.25 + ((index * 0.37) % 1) * 0.55;
      let [x, y] = [0, 0];
      for (let reach = 1.2; reach > 0.1; reach -= 0.01) {
        [x, y] = [side * Math.cos(up) * reach, 0.88 + Math.sin(up) * reach];
        if (form(x, y, z) < 0) break;
      }
      if (pattern === 'freckles') {
        part.add('skin', new SphereGeometry(0.05 + (index % 3) * 0.018, 9, 6), {
          at: [x, y, z],
          size: [0.6, 0.6, 1],
          colour: mark,
        });
      } else if (pattern === 'stars') {
        part.add('glow', star(5, 0.1, 0.045, 0.03), {
          at: [x, y, z],
          turn: [-up, 0, 0],
          colour: '#fff0a8',
        });
      } else {
        puffs(
          part,
          [x, y, z],
          [
            [0, 0, 0, 0.085],
            [0, -0.015, 0.1, 0.06],
            [0, -0.015, -0.1, 0.065],
          ],
          FOAM,
          detail,
        );
      }
    }
  }
  // A saddle-cloth hangs below the basket on both sides.
  const [front, rear] = [-1.12, 0.88];
  for (const side of [-1, 1]) {
    part.add(
      'cloth',
      sheet(pick(detail, 22, 12, 4), pick(detail, 6, 4, 2), (u, v) => {
        const z = front + (rear - front) * u;
        const scallop = 0.09 * Math.abs(Math.sin(u * Math.PI * 5));
        const y = 1.72 - v * (0.62 + scallop);
        let x = 1.1;
        while (x > 0.2 && form(x, y, z) > 0.03) x -= 0.02;
        return [side * Math.max(x, 0.5 + v * 0.26), y, z];
      }),
      { colour: cloth },
    );
  }
  // The basket: a floor, woven sides and a padded rim.
  const [half, bottom, top] = [0.72, 1.5, 2.12];
  const middle = (front + rear) / 2;
  const deep = rear - front;
  part.add('wood', soft([half * 2, 0.1, deep], 0.03, detail), {
    at: [0, bottom, middle],
    colour: '#a4763f',
  });
  const walls: readonly (readonly [Point, number, number])[] = [
    [[-half, 0, middle], Math.PI / 2, deep],
    [[half, 0, middle], Math.PI / 2, deep],
    [[0, 0, front], 0, half * 2],
    [[0, 0, rear], 0, half * 2],
  ];
  const rows = pick(detail, 6, 4, 1);
  for (const [[x, , z], yaw, long] of walls) {
    for (let row = 0; row < rows; row++) {
      const high = (top - bottom) / rows;
      part.add(
        'wood',
        soft(
          [long + 0.06, high * 0.92, 0.07],
          Math.min(0.03, high * 0.4),
          detail === 0 ? 1 : detail,
        ),
        {
          at: [x, bottom + (row + 0.5) * high, z],
          turn: [0, yaw, 0],
          colour: row % 2 ? '#b98548' : WICKER,
        },
      );
    }
    if (detail === 0) {
      for (let post = 1; post < Math.round(long / 0.2); post++) {
        const along = (post / Math.round(long / 0.2) - 0.5) * long;
        part.box(
          'wood',
          [0.045, top - bottom - 0.04, 0.095],
          {
            at: [x + (yaw ? 0 : along), (top + bottom) / 2, z + (yaw ? along : 0)],
            turn: [0, yaw, 0],
            colour: '#dcb272',
          },
          9,
        );
      }
    }
  }
  part.add(
    'cloth',
    tube(
      [
        [-half, top, front],
        [0, top, front - 0.02],
        [half, top, front],
        [half + 0.02, top, middle],
        [half, top, rear],
        [0, top, rear + 0.02],
        [-half, top, rear],
        [-half - 0.02, top, middle],
      ],
      0.07,
      detail,
      true,
    ),
    { colour: cloth },
  );
  for (const z of [-0.42, 0.42]) {
    put(part, bench({ width: 1.2, pad: cloth, shell: WICKER, back: 0.66 }, detail), [0, 2.02, z]);
    part.add('wood', soft([1.2, 0.36, 0.3], 0.03, detail), {
      at: [0, 1.72, z + 0.08],
      colour: WICKER,
    });
  }
  // A lantern on a pole in each back corner, with a string of flags between them.
  for (const side of [-1, 1]) {
    bar(
      part,
      'wood',
      [side * half, top, rear],
      [side * half, 3.12, rear],
      0.03,
      PAINT.darkOak,
      detail,
    );
    part.add('bulb', new SphereGeometry(0.09, pick(detail, 12, 7, 5), pick(detail, 9, 5, 3)), {
      at: [side * half, 3.2, rear],
      colour: PAINT.bulb,
    });
  }
  if (detail === 2) return part;
  const sag = (u: number): Point => [
    (u - 0.5) * 2 * half,
    3.06 - 0.22 * Math.sin(u * Math.PI),
    rear,
  ];
  part.add('cloth', tube([0, 0.25, 0.5, 0.75, 1].map(sag), 0.012, 1), { colour: PAINT.white });
  for (let index = 0; index < 6; index++) {
    const [x, y, z] = sag((index + 0.5) / 6);
    part.add(
      'cloth',
      sheet(1, 1, (u, v) => [x + (u - 0.5) * 0.18 * (1 - v * 0.98), y - v * 0.2, z]),
      { colour: [cloth, '#f7f2e4', '#f2b632'][index % 3] as string },
    );
  }
  // The blow-hole, with a small fountain in front of the basket.
  part.add('skin', new TorusGeometry(0.07, 0.025, 7, 16), {
    at: [0, 1.575, -1.36],
    turn: [1.2, 0, 0],
    colour: mark,
  });
  for (let index = 0; index < 5; index++) {
    const [x, , z] = round((index / 5) * TURN, 1, 0);
    part.add(
      'gloss',
      tube(
        [
          [0, 1.55, -1.38],
          [x * 0.05, 1.8, -1.4 + z * 0.05],
          [x * 0.17, 1.94, -1.42 + z * 0.17],
          [x * 0.27, 1.84, -1.43 + z * 0.27],
        ],
        0.026,
        1,
      ),
      { colour: index % 2 ? PALE : FOAM },
    );
  }
  return part;
}

/** A long side fin. Its root is at the origin, and it reaches out to one side. */
function fin(side: 1 | -1, detail: Detail): Part {
  const part = new Part();
  const form = mirroredFor(
    side,
    blend(
      0.08,
      limb([-0.12, 0, 0], [0.32, -0.1, 0.16], 0.13, 0.11),
      limb([0.32, -0.1, 0.16], [0.6, -0.12, 0.46], 0.11, 0.045),
    ),
  );
  // Pressed flat: the form is sampled in a space that is taller than the fin.
  const flat = (x: number, y: number, z: number) => form(x, y * 1.9 + 0.08, z * 0.62);
  part.add(
    'skin',
    sculpt(
      flat,
      [side === 1 ? -0.25 : -0.68, -0.32, -0.35],
      [side === 1 ? 0.68 : 0.25, 0.16, 0.95],
      pick(detail, 0.04, 0.07, 0.16),
      (_, y, z) => (z < -0.06 && y < 0 ? '#f2f7f8' : '#5d8fb4'),
    ),
  );
  return part;
}

const mirroredFor = (side: 1 | -1, form: ReturnType<typeof limb>): ReturnType<typeof limb> =>
  side === 1 ? form : (x, y, z) => form(-x, y, z);

/** The tail, with two flukes. Its root is at the origin, and it lies along +Z. */
function tail(detail: Detail): Part {
  const part = new Part();
  const half = blend(
    0.09,
    limb([0, 0, -0.08], [0, 0.03, 0.34], 0.19, 0.12),
    limb([0, 0.03, 0.3], [0.42, 0.05, 0.42], 0.13, 0.1),
    limb([0.42, 0.05, 0.42], [0.72, 0.06, 0.62], 0.1, 0.03),
  );
  const form = mirrored((x, y, z) => half(x, y * (1 + Math.min(1, Math.max(0, z)) * 1.6), z));
  part.add(
    'skin',
    sculpt(
      form,
      [-0.85, -0.3, -0.35],
      [0.85, 0.3, 0.75],
      pick(detail, 0.04, 0.07, 0.16),
      (x, _, z) => (z > 0.52 && Math.abs(x) > 0.2 ? '#f2f7f8' : '#5d8fb4'),
    ),
  );
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  'car-0': whale(
    { back: '#5d8fb4', belly: '#eef4f4', mark: '#406f94', cloth: RED, pattern: 'freckles' },
    detail,
  ),
  'car-1': whale(
    { back: '#4c5f9e', belly: '#d9def0', mark: '#34447c', cloth: '#f0b13c', pattern: 'stars' },
    detail,
  ),
  'car-2': whale(
    { back: '#7cc0dc', belly: '#fbf7ea', mark: '#4f9cbd', cloth: '#7d58a6', pattern: 'clouds' },
    detail,
  ),
  'fin-left': fin(-1, detail),
  'fin-right': fin(1, detail),
  tail: tail(detail),
})) satisfies ModelSource;
