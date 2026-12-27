import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, barrel, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  booth,
  bulbRing,
  hoopAt,
  panelledDrum,
  plot,
  put,
  round,
  shadedApart,
  stairs,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

/** As in the Ride's definition: the floor, and the arms, from their hinges. */
const FLOOR = 0.3;
const ARM = 4.2;
const HINGE = { radius: 1.5, height: 1.95 };

const SKIN = '#d9553b';
const SPOT = '#f08a4b';
const PALE = '#ffd9b8';
const SEA = '#1f7f92';

/** A branching coral. */
function coral(part: Part, at: Point, size: number, colour: string, detail: Detail): void {
  const own = new Part();
  const branch = (from: Point, angle: number, lean: number, long: number, level: number) => {
    const to: Point = [
      from[0] + Math.sin(angle) * Math.sin(lean) * long,
      from[1] + Math.cos(lean) * long,
      from[2] + Math.cos(angle) * Math.sin(lean) * long,
    ];
    bar(own, 'matte', from, to, 0.11 - level * 0.025, colour, detail === 0 ? 1 : 2);
    own.add('matte', new SphereGeometry(0.115 - level * 0.022, 7, 5), { at: to, colour });
    if (level >= pick(detail, 2, 1, 0)) return;
    for (const side of [-1, 1]) {
      branch(to, angle + side * 1.1 + level, lean + 0.28 * side + 0.15, long * 0.72, level + 1);
    }
  };
  for (const angle of [0.2, 2.3, 4.4]) branch([0, 0, 0], angle, 0.35, 0.6, 0);
  part.join(own, { at, size });
}

function starfish(part: Part, at: Point, turn: Point, size: number, colour: string): void {
  part.add('matte', star(5, size, size * 0.42, size * 0.3), { at, turn, colour });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 5, doors: [-3, 3], paving: '#dcc592', edge: '#f1e6c8', paths: 0.9 },
    detail,
  );
  // The sea: rings of painted waves that lap round the platform.
  part.add('gloss', new CylinderGeometry(6.95, 7.0, FLOOR - 0.06, pick(detail, 72, 36, 16)), {
    at: [0, FLOOR / 2, 0],
    colour: SEA,
  });
  const rings = pick(detail, 5, 5, 2);
  for (let index = 0; index < rings; index++) {
    const outer = 6.92 - (index * 5.2) / rings;
    const inner = outer - 5.2 / rings;
    const waves = 22 - index * 3;
    part.add(
      'gloss',
      sheet(pick(detail, waves * 7, waves * 4, waves), 1, (u, v) => {
        const angle = u * TURN;
        const crest = Math.abs(Math.sin(angle * waves * 0.5 + index)) * 0.24;
        const edge = v === 0 ? outer - (index === 0 ? 0 : crest) : inner - 0.3;
        return round(angle, edge, FLOOR - 0.02 + index * 0.006);
      }),
      { colour: index % 2 ? '#2c9aa9' : '#1f7f92' },
    );
  }
  hoopAt(part, 'gold', 6.98, 0.04, FLOOR - 0.03, PAINT.gold, detail);
  bulbRing(part, 7.0, FLOOR - 0.13, 66, 0.04, detail);
  for (const x of [-3, 3]) {
    stairs(part, { x, front: 7.15, back: 6.35, top: FLOOR, width: 1.6 }, PAINT.oak, detail);
  }
  coral(part, [-6.4, 0.05, -6.3], 1.25, '#ee6f6c', detail);
  coral(part, [6.5, 0.05, -5.9], 1.1, '#f4a340', detail);
  coral(part, [5.7, 0.05, -6.6], 0.8, '#c86bb0', detail);
  coral(part, [6.6, 0.05, 6.0], 0.8, '#ee6f6c', detail);
  // A treasure chest, washed up in a corner.
  part.add('wood', rounded([1.1, 0.5, 0.7], 0.04, detail), {
    at: [6.0, 0.33, 5.2],
    turn: [0, -0.7, 0],
    colour: '#7a4d28',
  });
  if (detail < 2) {
    const chest = new Part();
    chest.add('wood', new CylinderGeometry(0.36, 0.36, 1.1, 20, 1, false, 0, Math.PI), {
      at: [0, 0, 0],
      turn: [0, 0, Math.PI / 2],
      colour: '#7a4d28',
    });
    for (const x of [-0.4, 0, 0.4]) {
      chest.add('gold', new TorusGeometry(0.37, 0.03, 6, 16, Math.PI), {
        at: [x, 0, 0],
        turn: [0, Math.PI / 2, 0],
        colour: PAINT.gold,
      });
    }
    part.join(chest, { at: [6.18, 0.78, 5.0], turn: [-0.5, -0.7, 0] });
    for (let coin = 0; coin < 22; coin++) {
      const angle = coin * 2.4;
      const out = 0.05 + (coin / 22) * 0.4;
      part.add('gold', new CylinderGeometry(0.09, 0.09, 0.025, 10), {
        at: [6.0 + Math.sin(angle) * out, 0.68 - out * 0.22, 5.2 + Math.cos(angle) * out * 0.7],
        turn: [0.3 * Math.sin(coin), 0, 0.3 * Math.cos(coin)],
        colour: PAINT.gold,
      });
    }
  }
  barrel(part, [-6.55, 0.08, 4.9], 0.95, detail);
  if (detail < 2) {
    starfish(part, [-5.7, 0.12, 6.3], [-Math.PI / 2, 0, 0.4], 0.34, '#e5683c');
    starfish(part, [6.7, 0.12, -4.4], [-Math.PI / 2, 0, 1], 0.3, '#c86bb0');
    starfish(part, [-6.7, 0.12, -4.5], [-Math.PI / 2, 0, 2], 0.36, '#f2b632');
  }
  put(
    part,
    booth({ wall: SEA, roof: SKIN, trim: PAINT.cream }, detail),
    [-6.5, 0.02, 6.3],
    0.7,
    0.72,
  );
  return part;
}

/** The octopus itself, which turns with its arms. */
function hub(detail: Detail): Part {
  const part = new Part();
  panelledDrum(
    part,
    {
      radius: 1.36,
      bottom: FLOOR,
      top: HINGE.height - 0.45,
      panels: 16,
      colours: ['#1b4f66', PAINT.cream],
      badge: (index) => ({
        material: 'gloss',
        shape: star(5, 0.17, 0.07, 0.04),
        colour: index % 2 ? SKIN : PAINT.yellow,
      }),
    },
    detail,
  );
  const shoulders = Array.from({ length: 8 }, (_, index) => {
    const angle = (index / 8) * TURN;
    return limb(
      round(angle, 0.7, HINGE.height + 0.35),
      round(angle, HINGE.radius - 0.05, HINGE.height),
      0.42,
      0.26,
    );
  });
  const body = blend(
    0.22,
    egg([0, 3.9, -0.1], [1.42, 1.65, 1.4]),
    egg([0, 2.55, 0], [1.05, 0.85, 1.0]),
    mirrored(ball([0.62, 3.05, 0.95], 0.34)),
    ...shoulders,
  );
  part.add(
    'gloss',
    sculpt(
      body,
      [-1.95, 1.4, -1.95],
      [1.95, 5.7, 1.95],
      pick(detail, 0.085, 0.14, 0.26),
      (x, y, z) => {
        // Spots over the top of the head, and a pale underside.
        const spot = Math.sin(x * 3.7 + 0.6) * Math.sin(y * 3.3) * Math.cos(z * 3.9 + 0.4);
        if (y > 3.5 && spot > 0.3) return SPOT;
        return y < 1.85 ? SPOT : SKIN;
      },
    ),
  );
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.33, pick(detail, 22, 12, 7), pick(detail, 16, 8, 5)), {
      at: [side * 0.62, 3.1, 1.1],
      colour: PAINT.white,
    });
    part.add('gloss', new SphereGeometry(0.18, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
      at: [side * 0.58, 3.12, 1.31],
      colour: '#1c1a22',
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.055, 8, 6), {
      at: [side * 0.58 + 0.07, 3.22, 1.46],
      colour: PAINT.white,
    });
    part.add('gloss', new SphereGeometry(0.17, 12, 8), {
      at: [side * 0.98, 2.66, 0.82],
      size: [1, 0.65, 0.5],
      turn: [0, side * 0.8, 0],
      colour: '#f59a86',
    });
  }
  if (detail < 2) {
    part.add(
      'gloss',
      tube(
        [-0.42, -0.22, 0, 0.22, 0.42].map((x): Point => [
          x,
          2.45 + x * x * 1.1,
          1.02 - x * x * 0.45,
        ]),
        0.035,
        detail,
      ),
      { colour: '#7d1f1a' },
    );
  }
  // A ringmaster's hat, tipped to one side.
  const hat = new Part();
  const sides = pick(detail, 32, 16, 8);
  hat.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.98, 0.02],
        [1.02, 0.08],
        [0.62, 0.1],
        [0.58, 0.2],
        [0.66, 0.95],
        [0.64, 1.0],
        [0, 1.0],
      ],
      sides,
    ),
    { colour: '#1d2f4d' },
  );
  hat.add('gloss', new CylinderGeometry(0.62, 0.595, 0.2, sides, 1, true), {
    at: [0, 0.24, 0],
    colour: PAINT.yellow,
  });
  bulbRing(hat, 0.99, 0.09, 22, 0.05, detail);
  if (detail < 2) {
    hat.add('gold', star(5, 0.2, 0.08, 0.05), { at: [0, 0.6, 0.63], colour: PAINT.gold });
  }
  part.join(hat, { at: [0.12, 5.32, 0], turn: [0.06, 0, -0.16] });
  return part;
}

/** The height of a tentacle's middle for a place along it. It hangs, then curls up at the end. */
const curl = (along: number): number =>
  0.16 * Math.sin(along * Math.PI) - 0.42 * Math.sin(Math.max(0, along - 0.42) * 5.4) ** 2 * 0.8;

/** One tentacle, from its hinge out along -Z. */
function arm(detail: Detail): Part {
  const part = new Part();
  const thick = (along: number) => 0.27 - along * 0.13;
  const path = Array.from({ length: 12 }, (_, index): Point => {
    const along = index / 11;
    return [0, curl(along), -along * ARM];
  });
  part.add(
    'gloss',
    sweep({
      path,
      rows: pick(detail, 44, 20, 8),
      sides: pick(detail, 18, 10, 6),
      radius: (along) => thick(along),
    }),
    {
      colour: (x, y, z) => {
        const along = -z / ARM;
        const below = y - curl(Math.min(1, Math.max(0, along))) < -0.05;
        if (below) return PALE;
        return Math.sin(z * 5) * Math.sin(x * 20 + 1) > 0.45 ? SPOT : SKIN;
      },
    },
  );
  part.add('metal', new CylinderGeometry(0.17, 0.17, 0.62, pick(detail, 16, 9, 6)), {
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.steel,
  });
  // The tip holds a steel pin for the shell to turn on.
  part.add('metal', new CylinderGeometry(0.1, 0.14, 0.2, pick(detail, 14, 8, 5)), {
    at: [0, 0.06, -ARM],
    colour: PAINT.steel,
  });
  if (detail === 2) return part;
  const suckers = pick(detail, 13, 8, 0);
  for (let index = 0; index < suckers; index++) {
    const along = 0.1 + (index / suckers) * 0.86;
    for (const side of [-1, 1]) {
      const radius = thick(along);
      part.add('gloss', new TorusGeometry(radius * 0.3, radius * 0.12, 5, pick(detail, 12, 8, 6)), {
        at: [side * radius * 0.42, curl(along) - radius * 0.92, -along * ARM],
        turn: [Math.PI / 2, side * 0.4, 0],
        colour: PAINT.cream,
      });
    }
  }
  if (detail === 0) {
    for (let index = 0; index < 9; index++) {
      const along = 0.14 + index * 0.095;
      part.add('bulb', new SphereGeometry(0.045, 8, 6), {
        at: [0, curl(along) + thick(along) + 0.02, -along * ARM],
        colour: PAINT.bulb,
      });
    }
  }
  return part;
}

/** A scallop shell with a seat for two. It opens towards -Z. */
function shell(main: string, stripe: string, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 32, 16, 9);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0.12],
        [0.2, 0.14],
        [0.55, 0.22],
        [0.78, 0.4],
        [0.8, 0.44],
        [0, 0.44],
      ],
      sides,
    ),
    { colour: main },
  );
  // The fan of the shell, pressed into ribs.
  const ribs = 11;
  const fan = (u: number, v: number, out: number): Point => {
    const angle = (u * 2 - 1) * 2.05;
    const rib = Math.abs(Math.sin(u * ribs * Math.PI)) * 0.055 * v;
    const high = (1.0 + 0.62 * Math.cos(angle * 0.72)) * v + rib * 0.9;
    return round(angle, 0.7 + v * 0.13 + Math.sin(v * 2.2) * 0.12 + rib + out, 0.34 + high * 0.8);
  };
  const across = pick(detail, ribs * 6, ribs * 3, ribs);
  const tall = pick(detail, 8, 4, 2);
  const paint = (x: number, _: number, z: number) => {
    const share = (Math.atan2(x, z) / 2.05 + 1) / 2;
    return Math.abs(Math.sin(share * ribs * Math.PI)) > 0.62 ? main : stripe;
  };
  part.add(
    'gloss',
    sheet(across, tall, (u, v) => fan(u, v, 0)),
    { colour: paint },
  );
  part.add(
    'gloss',
    sheet(across, tall, (u, v) => fan(u, v, -0.05), true),
    {
      colour: PAINT.cream,
    },
  );
  part.add('cloth', rounded([1.12, 0.16, 0.56], 0.06, detail), {
    at: [0, 0.53, 0.2],
    colour: stripe,
  });
  part.add('cloth', rounded([1.02, 0.62, 0.14], 0.06, detail), {
    at: [0, 0.92, 0.5],
    turn: [0.12, 0, 0],
    colour: stripe,
  });
  if (detail === 2) return part;
  const edge = Array.from(
    { length: detail === 0 ? 45 : 23 },
    (_, index, all = detail === 0 ? 44 : 22) => fan(index / all, 1, -0.025),
  );
  part.add('gold', tube(edge, 0.03, 2), { colour: PAINT.gold });
  // Curls at the hinge of the shell, and a bar across both laps.
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.17, 14, 10), {
      at: [side * 0.62, 0.42, -0.42],
      size: [1, 0.8, 1.2],
      colour: stripe,
    });
  }
  part.add(
    'metal',
    tube(
      [
        [-0.68, 0.62, 0.1],
        [-0.62, 0.9, -0.08],
        [0, 0.93, -0.12],
        [0.62, 0.9, -0.08],
        [0.68, 0.62, 0.1],
      ],
      0.028,
      detail,
    ),
    { colour: PAINT.steel },
  );
  // A pearl on the back.
  part.add('bulb', new SphereGeometry(0.12, 14, 10), {
    at: [0, 0.62, 0.86],
    colour: '#fff3e2',
  });
  return part;
}

const SHELLS = [
  ['#f0778f', '#fbd0d8'],
  ['#3aa0b8', '#c9ecef'],
  ['#f3b53f', '#fdecc0'],
  ['#9566b8', '#e3d0f0'],
] as const;

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  ...Object.fromEntries(
    SHELLS.map(([main, stripe], index) => [`shell-${index}`, shell(main, stripe, detail)]),
  ),
})) satisfies ModelSource;
