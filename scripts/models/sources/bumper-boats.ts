import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import boats from '../../../src/simulation/content/rides/bumper-boats.json' with { type: 'json' };
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, archway, bar, beam, rounded, sheet, tube } from '../kit/fairground.ts';
import { rock, tree } from '../kit/landscape.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { platform } from '../kit/rustic.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { canopy } from '../kit/stands.ts';
import {
  LYING,
  bunting,
  fence,
  hem,
  jet,
  lamp,
  oblong,
  posy,
  seat,
  sign,
  sinew,
} from '../kit/waterways-rides.ts';
import type { Point } from '../kit/waterways-rides.ts';

const { motion } = boats;
const { halfWidth: WIDE, halfDepth: DEEP, corner: CORNER } = motion.ground;
const LEVEL = motion.floor;
const HALF = [10.35, 11.85] as const;
const [WAY_IN, WAY_OUT] = [-6, 6];
const DECK = 0.95;

/** The rubber rings, and the creature on the bow of each. */
const LOOKS = [
  { tube: '#f4c52e', stripe: '#fbf6ea', trim: '#e8702a', creature: 'duck' },
  { tube: '#4fae4c', stripe: '#d9efb0', trim: '#e9d13c', creature: 'frog' },
  { tube: '#e0503d', stripe: '#fbe3c8', trim: '#fbf6ea', creature: 'crab' },
  { tube: '#5a87b8', stripe: '#fbf6ea', trim: '#d1382e', creature: 'shark' },
  { tube: '#a363b8', stripe: '#f4c6e0', trim: '#f2b632', creature: 'octopus' },
] as const;
type Look = (typeof LOOKS)[number];

/** A friendly head on the front of a boat, low enough to see over. */
function creature(part: Part, { creature: kind, tube, trim }: Look, detail: Detail): void {
  const cell = pick(detail, 0.034, 0.055, 0.16);
  const eyes = (x: number, y: number, z: number, size: number) => {
    if (detail === 2) return;
    for (const side of [-1, 1]) {
      part.add('gloss', new SphereGeometry(size, 10, 8), {
        at: [side * x, y, z],
        colour: PAINT.white,
      });
      part.add('gloss', new SphereGeometry(size * 0.55, 8, 6), {
        at: [side * x, y + size * 0.1, z - size * 0.62],
        colour: '#17130f',
      });
    }
  };
  if (kind === 'duck') {
    part.add(
      'gloss',
      sculpt(
        blend(0.08, ball([0, 0.68, -0.84], 0.21), limb([0, 0.36, -0.76], [0, 0.6, -0.8], 0.17)),
        [-0.3, 0.2, -1.1],
        [0.3, 0.95, -0.5],
        cell,
        () => tube,
      ),
    );
    part.add('gloss', new SphereGeometry(0.12, pick(detail, 14, 8, 5), pick(detail, 8, 5, 4)), {
      at: [0, 0.64, -1.05],
      size: [1, 0.36, 1],
      colour: trim,
    });
    eyes(0.1, 0.76, -0.99, 0.045);
  } else if (kind === 'frog') {
    part.add(
      'gloss',
      sculpt(
        blend(
          0.06,
          egg([0, 0.5, -0.82], [0.27, 0.17, 0.19]),
          mirrored(ball([0.15, 0.66, -0.84], 0.085)),
        ),
        [-0.36, 0.25, -1.1],
        [0.36, 0.82, -0.55],
        cell,
        (x, y, z) => (Math.abs(y - 0.47 - x * x * 0.9) < 0.016 && z < -0.9 ? '#285c2a' : tube),
      ),
    );
    eyes(0.15, 0.69, -0.89, 0.06);
  } else if (kind === 'crab') {
    part.add(
      'gloss',
      sculpt(
        blend(
          0.05,
          egg([0, 0.47, -0.8], [0.28, 0.15, 0.2]),
          mirrored(limb([0.26, 0.46, -0.84], [0.42, 0.6, -0.86], 0.045)),
          mirrored(ball([0.44, 0.68, -0.88], 0.1)),
          mirrored(limb([0.1, 0.55, -0.88], [0.11, 0.7, -0.9], 0.026)),
        ),
        [-0.6, 0.28, -1.05],
        [0.6, 0.85, -0.55],
        cell,
        () => tube,
      ),
    );
    eyes(0.11, 0.74, -0.91, 0.05);
  } else if (kind === 'shark') {
    part.add(
      'gloss',
      sculpt(
        blend(
          0.06,
          egg([0, 0.44, -0.86], [0.2, 0.15, 0.3]),
          limb([0, 0.5, -0.74], [0, 0.74, -0.62], 0.08, 0.02),
        ),
        [-0.3, 0.22, -1.2],
        [0.3, 0.85, -0.5],
        cell,
        (_, y) => (y < 0.4 ? '#eef0ee' : tube),
      ),
    );
    eyes(0.14, 0.5, -1.0, 0.035);
  } else {
    part.add(
      'gloss',
      sculpt(
        blend(
          0.06,
          egg([0, 0.62, -0.8], [0.2, 0.25, 0.19]),
          ...[-0.3, -0.12, 0.12, 0.3].map((x) =>
            limb([x * 0.5, 0.44, -0.84], [x * 1.2, 0.36, -1.0 + Math.abs(x) * 0.6], 0.06, 0.04),
          ),
        ),
        [-0.5, 0.25, -1.1],
        [0.5, 0.95, -0.5],
        cell,
        () => tube,
      ),
    );
    eyes(0.08, 0.68, -0.97, 0.05);
  }
}

/** A round rubber boat with a motor on the back. Its driver faces -Z, and the water is at 0. */
function boat(look: Look, detail: Detail): Part {
  const part = new Part();
  const { tube: colour, stripe, trim } = look;
  const [round, sides] = [pick(detail, 48, 28, 8), pick(detail, 14, 8, 4)];
  const [middle, thick] = [0.69, 0.27];
  // The ring is in eight lengths, plain and striped by turns, with a seam between them.
  for (let length = 0; length < 8; length++) {
    part.add(
      'gloss',
      sheet(
        sides,
        Math.max(1, round / 8),
        (u, v) => {
          const angle = ((length + v) / 8) * Math.PI * 2;
          const about = u * Math.PI * 2;
          const pinch = 1 - 0.045 * Math.abs(Math.cos(v * Math.PI)) ** 9;
          const out = middle + Math.cos(about) * thick * pinch;
          return [
            Math.sin(angle) * out,
            0.17 + Math.sin(about) * thick * pinch,
            Math.cos(angle) * out,
          ];
        },
        true,
      ),
      { colour: length % 2 ? stripe : colour },
    );
  }
  part.add('matte', new TorusGeometry(middle + thick - 0.02, 0.035, pick(detail, 6, 5, 3), round), {
    at: [0, 0.17, 0],
    turn: LYING,
    colour: '#2b2f36',
  });
  part.add('gloss', new CylinderGeometry(0.56, 0.5, 0.1, pick(detail, 28, 16, 9)), {
    at: [0, 0.02, 0],
    colour: '#e9e2d2',
  });
  seat(
    part,
    {
      at: [0, motion.car.seats[0]?.y ?? 0.42, 0.22],
      width: 0.56,
      back: 0.42,
      colour: trim,
      legs: 0.34,
    },
    detail,
  );
  // The console that holds the wheel.
  part.add('gloss', rounded([0.34, 0.4, 0.18], 0.06, detail), {
    at: [0, 0.36, -0.44],
    turn: [0.3, 0, 0],
    colour: '#e9e2d2',
  });
  creature(part, look, detail);
  // The motor, with a cowl and a propeller guard that go down into the water.
  part.add('gloss', rounded([0.26, 0.34, 0.3], 0.08, detail), {
    at: [0, 0.62, 0.92],
    colour: trim,
  });
  part.add('gloss', rounded([0.28, 0.07, 0.32], 0.03, detail), {
    at: [0, 0.6, 0.92],
    colour: PAINT.white,
  });
  part.box('metal', [0.1, 0.62, 0.14], { at: [0, 0.2, 0.96], colour: PAINT.iron });
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    // Rope handles along the ring.
    part.add('cloth', new TorusGeometry(0.14, 0.018, 6, 14, Math.PI), {
      at: [side * middle, 0.42, 0.02],
      turn: [0, Math.PI / 2, 0],
      colour: PAINT.white,
    });
  }
  return part;
}

function wheel(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    new TorusGeometry(0.15, 0.022, pick(detail, 8, 6, 4), pick(detail, 26, 14, 8)),
    {
      colour: '#23262a',
    },
  );
  for (let spoke = 0; spoke < 3; spoke++) {
    const angle = (spoke / 3) * Math.PI * 2;
    bar(
      part,
      'metal',
      [0, 0, 0],
      [Math.sin(angle) * 0.14, Math.cos(angle) * 0.14, 0],
      0.013,
      PAINT.steel,
      1,
    );
  }
  part.add('gloss', new SphereGeometry(0.035, 10, 7), { colour: PAINT.red });
  bar(part, 'metal', [0, 0, -0.01], [0, 0, -0.16], 0.02, PAINT.iron, 1);
  return part;
}

/** The pool is like a paddling pool that somebody has blown up far too big. */
function paddlingPool(part: Part, detail: Detail): void {
  const each = pick(detail, 12, 7, 3);
  const inner = oblong([WIDE, DEEP], CORNER, each);
  const sides = pick(detail, 10, 7, 4);
  const ringed = (y: number, thick: number, colour: string) => {
    const outline = Array.from({ length: sides + 1 }, (_, index) => {
      const about = (index / sides) * Math.PI * 2;
      return [0.05 + thick + Math.cos(about) * thick, y + Math.sin(about) * thick] as const;
    });
    part.add('gloss', hem(inner, outline, true), { colour });
  };
  ringed(0.3, 0.33, '#e0503d');
  ringed(0.72, 0.31, '#fbf6ea');
  ringed(1.1, 0.29, '#2f8fb8');
  const count = inner.length;
  part.add(
    'water',
    sheet(
      count,
      pick(detail, 7, 4, 1),
      (u, v) => {
        const [x, z] = inner[Math.round(u * count) % count] ?? [0, 0];
        return [x * v * 1.02, LEVEL, z * v * 1.02];
      },
      true,
    ),
    { colour: '#2f9fb4' },
  );
  if (detail === 2) return;
  // Fish painted on the middle ring, and a stopper to let the air out.
  const along = oblong([WIDE + 0.68, DEEP + 0.68], CORNER + 0.68, 5);
  const colours = [PAINT.yellow, '#e0503d', '#4fae4c', '#a363b8'];
  const spots: [number, number, number][] = [];
  for (let x = -5.6; x <= 5.7; x += 1.6)
    spots.push([x, DEEP + 0.67, 0], [x, -DEEP - 0.67, Math.PI]);
  for (let z = -3; z <= 3.1; z += 1.5)
    spots.push([WIDE + 0.67, z, Math.PI / 2], [-WIDE - 0.67, z, -Math.PI / 2]);
  spots.forEach(([x, z, turn], index) => {
    const fish = polygon([
      [-0.3, 0],
      [-0.14, 0.13],
      [0.08, 0.13],
      [0.2, 0.03],
      [0.34, 0.13],
      [0.34, -0.13],
      [0.2, -0.03],
      [0.08, -0.13],
      [-0.14, -0.13],
    ]);
    part.add('gloss', cutout(fish, 0.02, detail), {
      at: [x, 0.72, z],
      turn: [0, turn, 0],
      colour: colours[index % 4] ?? PAINT.yellow,
    });
  });
  const [px, pz] = along[2] ?? [0, 0];
  part.add('gloss', new CylinderGeometry(0.11, 0.13, 0.16, 14), {
    at: [px, 0.32, pz],
    turn: [Math.PI / 2, 0, 0.7],
    colour: PAINT.yellow,
  });
}

/** A great blue whale behind the pool, who blows a fountain. It lies along X, with its head left. */
function whale(part: Part, detail: Detail): void {
  const [x, z] = [-0.6, -9.75];
  const own = new Part();
  const body = blend(
    0.5,
    egg([-2.2, 1.45, 0], [2.5, 1.7, 1.55]),
    egg([0.2, 1.2, 0], [2.6, 1.35, 1.25]),
    sinew([
      [1.4, 1.1, 0, 1.0],
      [3.2, 1.0, 0, 0.66],
      [4.7, 1.55, 0, 0.42],
      [5.5, 2.7, 0, 0.27],
      [5.65, 3.6, 0, 0.17],
    ]),
    egg([5.4, 4.0, 0.62], [0.36, 0.15, 0.78]),
    egg([5.4, 4.0, -0.62], [0.36, 0.15, 0.78]),
  );
  // The mouth is one long smile, right round the front of the head.
  const bends = pick(detail, 24, 14, 8);
  const smile = Array.from({ length: bends + 1 }, (_, index): Point => {
    const angle = (index / bends - 0.5) * 3.5;
    const y = 1.3 + 0.42 * (angle / 1.75) ** 4;
    const level = Math.sqrt(1 - ((y - 1.45) / 1.7) ** 2);
    const out = level / Math.hypot(Math.cos(angle) / 2.5, Math.sin(angle) / 1.55);
    return [-2.2 - Math.cos(angle) * out, y, Math.sin(angle) * out];
  });
  own.add('gloss', tube(smile, 0.055, detail), { colour: '#7a2f3c' });
  own.add(
    'gloss',
    sculpt(body, [-5, -0.3, -1.8], [6.3, 4.6, 1.8], pick(detail, 0.15, 0.24, 0.4), (px, py, pz) => {
      const isBelly = px < 1.4 && py < (px < -1.4 ? 1.3 : 1.3 - (px + 1.4) * 0.3);
      if (isBelly) return Math.sin((py + pz * 0.2) * 24) > 0.1 ? '#dfeaf0' : '#b8cfdc';
      return Math.sin(px * 3.1) * Math.sin(py * 3.7 + pz * 2) > 0.72 ? '#4f93c4' : '#3579ad';
    }),
  );
  // A flipper, an eye, a cheek and a straw hat that is much too small.
  own.add(
    'gloss',
    sculpt(
      sinew([
        [-0.5, 0.9, 1.2, 0.3],
        [0.1, 0.55, 1.75, 0.26],
        [0.8, 0.35, 1.95, 0.12],
      ]),
      [-1, 0, 0.7],
      [1.2, 1.4, 2.2],
      pick(detail, 0.11, 0.18, 0.3),
      () => '#2f6d9e',
    ),
  );
  const eye: Point = [-2.85, 2.2, 1.3];
  own.add('gloss', new SphereGeometry(0.26, pick(detail, 20, 12, 6), pick(detail, 14, 8, 5)), {
    at: eye,
    colour: PAINT.white,
  });
  own.add('gloss', new SphereGeometry(0.16, pick(detail, 16, 10, 5), pick(detail, 12, 7, 4)), {
    at: [eye[0] - 0.03, eye[1] - 0.02, eye[2] + 0.16],
    colour: '#16202c',
  });
  own.add('gloss', new SphereGeometry(0.05, 8, 6), {
    at: [eye[0] - 0.09, eye[1] + 0.06, eye[2] + 0.3],
    colour: PAINT.white,
  });
  own.add('gloss', new SphereGeometry(0.24, pick(detail, 16, 10, 5), pick(detail, 10, 6, 4)), {
    at: [-1.75, 1.95, 1.42],
    size: [1, 0.7, 0.4],
    colour: '#f08a94',
  });
  const hat: Point = [-3.35, 3.06, 0.25];
  own.add('cloth', new CylinderGeometry(0.78, 0.8, 0.05, pick(detail, 30, 16, 8)), {
    at: hat,
    turn: [0.12, 0, 0.3],
    colour: '#e3bf6b',
  });
  own.add('cloth', new CylinderGeometry(0.36, 0.42, 0.36, pick(detail, 24, 14, 7)), {
    at: [hat[0] - 0.06, hat[1] + 0.19, hat[2]],
    turn: [0.12, 0, 0.3],
    colour: '#e8c87a',
  });
  own.add('cloth', new CylinderGeometry(0.425, 0.435, 0.1, pick(detail, 24, 14, 7)), {
    at: [hat[0] - 0.02, hat[1] + 0.09, hat[2]],
    turn: [0.12, 0, 0.3],
    colour: PAINT.red,
  });
  // The fountain goes straight up, and falls all round on to its back.
  const spout: Point = [-1.5, 3.05, 0];
  own.add('gloss', new TorusGeometry(0.2, 0.07, pick(detail, 8, 6, 4), pick(detail, 20, 12, 7)), {
    at: spout,
    turn: LYING,
    colour: '#2f6d9e',
  });
  const plumes = pick(detail, 9, 7, 4);
  for (let plume = 0; plume < plumes; plume++) {
    const angle = (plume / plumes) * Math.PI * 2;
    const out = 1.15 + (plume % 2) * 0.25;
    jet(
      own,
      spout,
      [
        spout[0] + Math.sin(angle) * out,
        spout[1] - 0.45 - Math.abs(Math.cos(angle)) * 0.4,
        spout[2] + Math.cos(angle) * out,
      ],
      1.9 + (plume % 2) * 0.35,
      [0.07, 0.13],
      detail === 0 ? 1 : 2,
    );
  }
  part.join(own, { at: [x, 0.55, z] });
  part.add('water', new CylinderGeometry(1, 1, 0.6, pick(detail, 40, 24, 12)), {
    at: [x + 0.4, 0.36, z],
    size: [6.6, 1, 1.95],
    colour: '#2f9fb4',
  });
  const stones = pick(detail, 34, 26, 18);
  for (let stone = 0; stone < stones; stone++) {
    const angle = (stone / stones) * Math.PI * 2;
    rock(
      part,
      [x + 0.4 + Math.cos(angle) * 6.7, 0.22, z + Math.sin(angle) * 1.95],
      0.5 + random() * 0.14,
      detail === 2 ? 2 : 1,
      ['#b9ad95', '#d6cbb2'],
    );
  }
}

/** A tall white chair for the lifeguard, with a parasol and a lifebelt. */
function lookout(
  part: Part,
  [x, z]: readonly [number, number],
  turn: number,
  detail: Detail,
): void {
  const own = new Part();
  for (const dx of [-0.42, 0.42]) {
    beam(own, [dx * 1.35, 0, 0.62], [dx, 1.8, 0.3], 0.1, PAINT.white, 0.02);
    beam(own, [dx * 1.35, 0, -0.5], [dx, 1.8, -0.3], 0.1, PAINT.white, 0.02);
    beam(own, [dx, 1.8, -0.28], [dx, 2.55, -0.36], 0.09, PAINT.white, 0.02);
    beam(own, [dx, 2.1, -0.3], [dx, 2.1, 0.32], 0.07, PAINT.white, 0.02);
  }
  for (const y of [0.45, 0.9, 1.35]) {
    beam(own, [-0.52, y, 0.52 - y * 0.12], [0.52, y, 0.52 - y * 0.12], 0.07, PAINT.white, 0.02);
  }
  own.add('wood', soft([0.95, 0.08, 0.72], 0.02, detail), {
    at: [0, 1.82, 0],
    colour: PAINT.white,
  });
  for (const y of [2.15, 2.4]) {
    own.add('wood', soft([0.92, 0.16, 0.05], 0.02, detail), {
      at: [0, y, -0.34],
      colour: PAINT.white,
    });
  }
  bar(own, 'metal', [0.52, 1.6, -0.36], [0.52, 3.7, -0.36], 0.035, PAINT.steel, detail);
  canopy(
    own,
    {
      at: [0.4, 3.35, -0.1],
      radius: 1.15,
      rise: 0.42,
      colours: ['#e0503d', '#fbf6ea'],
      panels: 10,
      hem: 0.16,
      curve: 1,
    },
    detail,
  );
  for (let piece = 0; piece < 8; piece++) {
    own.add(
      'gloss',
      new TorusGeometry(0.26, 0.075, pick(detail, 8, 6, 4), pick(detail, 6, 4, 2), Math.PI / 4),
      {
        at: [0, 1.2, 0.5],
        turn: [-0.12, 0, (piece / 8) * Math.PI * 2],
        colour: piece % 2 ? PAINT.white : '#e0503d',
      },
    );
  }
  part.join(own, { at: [x, 0.1, z], turn: [0, turn, 0] });
}

function site(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [21, 0.12, 24], { at: [0, 0.04, 0], colour: '#dcc79a' }, 1.2);
  if (detail < 2) {
    // Slabs in a soft chequer all round the pool.
    const size = 1.5;
    for (let column = 0; column < 14; column++) {
      for (let row = 0; row < 16; row++) {
        const [x, z] = [(column - 6.5) * size, (row - 7.5) * size];
        if (Math.abs(x) < WIDE - 1.2 && Math.abs(z) < DEEP - 1.2) continue;
        part.box(
          'matte',
          [size - 0.04, 0.03, size - 0.04],
          { at: [x, 0.105, z], colour: (column + row) % 2 ? '#e9d8b0' : '#dcc592', vary: 0.04 },
          9,
        );
      }
    }
  }
  paddlingPool(part, detail);
  whale(part, detail);
  platform(
    part,
    {
      left: -8,
      right: 8,
      near: DEEP + 0.85,
      far: 10.1,
      top: DECK,
      front: 11.6,
      ways: [WAY_IN, WAY_OUT],
    },
    detail,
  );
  // The sign stands over the middle of the deck, between two poles striped like rock.
  for (const side of [-1, 1]) {
    for (let band = 0; band < 8; band++) {
      part.add('gloss', new CylinderGeometry(0.1, 0.1, 0.42, pick(detail, 16, 9, 6)), {
        at: [side * 2.95, DECK + 0.21 + band * 0.42, 9.95],
        colour: band % 2 ? PAINT.white : '#e0503d',
      });
    }
    part.add('gloss', new SphereGeometry(0.24, pick(detail, 20, 12, 6), pick(detail, 14, 8, 5)), {
      at: [side * 2.95, DECK + 3.55, 9.95],
      colour: (_, y) => (Math.floor(y * 9) % 2 ? PAINT.yellow : '#2f8fb8'),
    });
    lamp(part, [side * 7.7, DECK, 9.75], 2.1, detail, { colour: '#2f8fb8' });
  }
  sign(
    part,
    'BUMPER BOATS',
    { at: [0, DECK + 2.72, 9.95], wide: 5.7, high: 0.92, board: '#1f6f9a', size: 0.44, both: true },
    detail,
  );
  const flags = [PAINT.red, PAINT.yellow, '#2f8fb8', '#4fae4c'];
  for (const side of [-1, 1]) {
    bunting(
      part,
      [side * 3.05, DECK + 3.2, 9.95],
      [side * 7.7, DECK + 2.1, 9.75],
      0.3,
      flags,
      detail,
    );
  }
  lookout(part, [-9.55, 5.2], Math.PI / 2, detail);
  // Rings for later, stacked by the way out.
  for (const [index, colour] of ['#f4c52e', '#e0503d', '#4fae4c'].entries()) {
    part.add(
      'gloss',
      new TorusGeometry(0.42, 0.16, pick(detail, 10, 7, 4), pick(detail, 26, 16, 8)),
      {
        at: [9.5, 0.28 + index * 0.31, 7.6],
        turn: LYING,
        colour,
      },
    );
  }
  for (const [x, z, tall] of [
    [9.35, 10.6, 5],
    [-9.4, 10.6, 4.4],
    [9.5, -10.9, 5.4],
    [-9.5, -10.9, 4.8],
  ] as const) {
    tree(part, 'palm', [x, 0.08, z], tall, detail);
    for (const [dx, dz] of [
      [0.5, 0.2],
      [-0.45, 0.35],
      [0.1, -0.5],
    ] as const) {
      posy(part, [x + dx, 0.08, z + dz], 0.3, detail, dx > 0 ? '#f2b632' : '#f08a94');
    }
  }
  // A bucket and spade, and a ball that somebody forgot.
  part.add('gloss', new CylinderGeometry(0.24, 0.17, 0.4, pick(detail, 18, 10, 6)), {
    at: [9.6, 0.3, 2.2],
    colour: PAINT.red,
  });
  part.add('gloss', new ConeGeometry(0.21, 0.16, pick(detail, 16, 10, 6)), {
    at: [9.6, 0.55, 2.2],
    colour: '#e6c98a',
  });
  bar(part, 'wood', [9.75, 0.5, 2.25], [9.95, 1.02, 2.3], 0.022, PAINT.yellow, 1);
  part.add('gloss', new SphereGeometry(0.3, pick(detail, 24, 14, 7), pick(detail, 16, 9, 5)), {
    at: [9.5, 0.4, 0.9],
    colour: (px, _, pz) =>
      Math.floor((Math.atan2(px - 9.5, pz - 0.9) / Math.PI) * 3 + 3) % 2 ? PAINT.white : '#e0503d',
  });
  fence(part, HALF, [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, HALF[1]], true, detail);
  archway(part, [WAY_OUT, 0, HALF[1]], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    wheel: wheel(detail),
    ...Object.fromEntries(LOOKS.map((look, index) => [`car-${index}`, boat(look, detail)])),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
