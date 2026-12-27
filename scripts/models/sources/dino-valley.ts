import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { PAINT, bar, bulb, lantern, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import {
  boulder,
  bump,
  faceted,
  fern,
  palm,
  rockFace,
  rope,
  skyline,
  vine,
} from '../kit/scenery.ts';
import { lettering } from '../kit/letters.ts';
import {
  darkness,
  definitionFor,
  lightUp,
  partitions,
  pierced,
  rails,
  room,
} from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { frontRuns, logFence, outsideRails, station } from '../kit/station.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';

type Point = [number, number, number];

const { motion, interior } = definitionFor('dino-valley', 'dark-ride');

const ROCK = '#a08a6c';
const DARK_ROCK = '#7d6a55';
const MOSS = '#7c9a4e';
const LOG = '#8a5f3a';
const GRASS = '#6f8f45';
const FRONT = 4.05;
const DOORS = [-10, 10];
const WAYS = [-4.5, 4.5] as const;
const TRACK = { rail: PAINT.steel, bed: '#5d4a36' };

const LAMPS: readonly Lamp[] = [
  { at: [8.8, 3.6, 2.2], colour: '#ffd27a', reach: 5.4, power: 1.1 },
  { at: [8.8, 3.4, -3.4], colour: '#ffb35c', reach: 5.4, power: 1.1 },
  { at: [8.2, 3.6, -7.4], colour: '#6fc4ff', reach: 5, power: 0.7 },
  { at: [2.6, 4.2, -3.6], colour: '#9adfff', reach: 6.4, power: 1.1 },
  { at: [-1.6, 3.4, -5.4], colour: '#62e0c8', reach: 5.4, power: 0.8 },
  { at: [0, 4.2, 1.6], colour: '#c6b4ff', reach: 6, power: 0.9 },
  { at: [-6.9, 3.9, -4.1], colour: '#ff7a2c', reach: 5.4, power: 1.5 },
  { at: [-8.2, 0.6, -3.0], colour: '#ff5a1c', reach: 3.4, power: 1 },
  { at: [-9, 3.6, 1.6], colour: '#ffcf8a', reach: 4.8, power: 1.2 },
  { at: [-7.2, 0.8, 0.4], colour: '#ff6a3c', reach: 2.8, power: 0.7 },
];
const AMBIENT = '#c3cad2';
const lit = (part: Part, at: Point): Part => lightUp(part, LAMPS, AMBIENT, at);

/** Paints an animal: darker stripes over its back, and a pale belly. */
const hide =
  (back: string, stripe: string, belly: string, low: number, every = 7) =>
  (x: number, y: number, z: number): string => {
    if (y < low + 0.05 * Math.sin(z * 9)) return belly;
    return Math.sin(z * every + Math.sin(x * 6) * 0.9 + y * 2) > 0.62 ? stripe : back;
  };

const eyes = (
  part: Part,
  [x, y, z]: Point,
  size: number,
  detail: Detail,
  colour = '#ffd23c',
): void => {
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(size, 12, 9), { at: [side * x, y, z], colour });
    part.add('gloss', new SphereGeometry(size * 0.55, 8, 6), {
      at: [side * (x + size * 0.55), y + size * 0.05, z + size * 0.42],
      colour: '#100c08',
    });
  }
};

/** A row of teeth along both sides of a jaw. */
const teeth = (
  part: Part,
  count: number,
  at: (share: number) => Point,
  long: number,
  detail: Detail,
): void => {
  if (detail === 2) return;
  for (let tooth = 0; tooth < count; tooth++) {
    const [x, y, z] = at((tooth + 0.5) / count);
    for (const side of [-1, 1]) {
      part.add('gloss', new ConeGeometry(Math.abs(long) * 0.3, Math.abs(long), 5), {
        at: [side * x, y + long / 2, z],
        turn: [long < 0 ? Math.PI : 0, 0, 0],
        colour: '#fff6dd',
      });
    }
  }
};

const LEATHER = hide('#6d8f3e', '#3f5a2a', '#d9c98f', 0.1, 6);

/** The front half of the great hunter. Its hips are at the origin and it faces +Z. */
function tyrant(detail: Detail): Part {
  const part = new Part();
  const form: Form = carve(
    0.05,
    blend(
      0.22,
      egg([0, 0.05, -0.05], [0.42, 0.5, 0.62]),
      egg([0, 0.28, 0.5], [0.36, 0.42, 0.5]),
      limb([0, 0.5, 0.75], [0, 0.95, 1.08], 0.26, 0.22),
      egg([0, 1.06, 1.3], [0.25, 0.25, 0.36]),
      egg([0, 0.99, 1.66], [0.17, 0.15, 0.36]),
      mirrored(ball([0.13, 1.2, 1.36], 0.07)),
      limb([0, 0.05, -0.5], [0, 0.12, -1.3], 0.36, 0.16),
    ),
    egg([0, 0.82, 1.66], [0.12, 0.07, 0.36]),
  );
  part.add(
    'matte',
    sculpt(form, [-0.7, -0.7, -1.5], [0.7, 1.55, 2.2], pick(detail, 0.07, 0.11, 0.22), (x, y, z) =>
      LEATHER(x, y + 0.35 - z * 0.42, z),
    ),
  );
  for (const side of [-1, 1]) {
    // Small arms, with two claws each.
    part.add(
      'matte',
      tube(
        [
          [side * 0.28, 0.1, 0.74],
          [side * 0.38, -0.12, 0.86],
          [side * 0.32, -0.12, 1.08],
        ],
        0.055,
        detail,
      ),
      { colour: '#6d8f3e' },
    );
    if (detail < 2) {
      for (const claw of [-0.03, 0.03]) {
        part.add('gloss', new ConeGeometry(0.02, 0.12, 5), {
          at: [side * 0.31 + claw, -0.15, 1.15],
          turn: [2, 0, 0],
          colour: '#efe3c4',
        });
      }
    }
  }
  teeth(part, pick(detail, 9, 6, 0), (u) => [0.15 - u * 0.05, 0.9, 1.36 + u * 0.52], -0.1, detail);
  eyes(part, [0.185, 1.17, 1.46], 0.055, detail);
  return part;
}

function jaw(detail: Detail, long: number, colour: string, wide: number): Part {
  const part = new Part();
  const form = blend(
    0.05,
    egg([0, -0.05, long * 0.5], [wide, 0.075, long * 0.52]),
    mirrored(ball([wide * 0.8, 0, 0.03], 0.06)),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-0.3, -0.2, -0.12],
      [0.3, 0.14, long + 0.15],
      pick(detail, 0.045, 0.07, 0.14),
      (x, y) => (y > -0.02 && Math.abs(x) < wide * 0.7 ? '#b8455a' : colour),
    ),
  );
  teeth(part, 7, (u) => [wide * (0.85 - u * 0.4), -0.02, long * (0.35 + u * 0.55)], 0.08, detail);
  return part;
}

/** Legs and a tail, which stay where they are while the rest of it lunges. */
function tyrantLegs(detail: Detail): Part {
  const part = new Part();
  const leg = mirrored(
    blend(
      0.1,
      limb([0.34, 1.85, -0.05], [0.42, 1.05, 0.26], 0.33, 0.19),
      limb([0.42, 1.05, 0.26], [0.42, 0.42, -0.18], 0.17, 0.1),
      limb([0.42, 0.42, -0.18], [0.42, 0.12, 0.08], 0.1, 0.09),
      limb([0.42, 0.09, 0.05], [0.34, 0.06, 0.42], 0.08, 0.055),
      limb([0.42, 0.09, 0.05], [0.54, 0.06, 0.4], 0.08, 0.055),
    ),
  );
  part.add(
    'matte',
    sculpt(
      leg,
      [-0.85, -0.03, -0.45],
      [0.85, 2.25, 0.6],
      pick(detail, 0.07, 0.11, 0.22),
      (x, y, z) => LEATHER(x, y - 0.2, z),
    ),
  );
  return part;
}

/** A gentle giant that stands in the lake. It faces +Z, and its neck is a part of its own. */
function longBody(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.3,
    egg([0, 1.5, 0], [0.95, 0.85, 1.55]),
    egg([0, 1.75, 1.15], [0.55, 0.55, 0.6]),
    mirrored(limb([0.55, 1.2, 0.95], [0.6, 0.1, 0.98], 0.32, 0.24)),
    mirrored(limb([0.58, 1.2, -0.95], [0.62, 0.1, -1.0], 0.36, 0.26)),
    limb([0, 1.6, -1.2], [0, 1.5, -1.9], 0.45, 0.28),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-1.2, -0.05, -2.2],
      [1.2, 2.6, 1.95],
      pick(detail, 0.1, 0.16, 0.3),
      hide('#5f8fa8', '#3f6a86', '#d3dcc4', 1.05, 4),
    ),
  );
  return part;
}

function longNeck(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.12,
    limb([0, -0.1, -0.1], [0, 0.75, 0.55], 0.42, 0.26),
    limb([0, 0.75, 0.55], [0, 1.75, 0.75], 0.26, 0.17),
    limb([0, 1.75, 0.75], [0, 2.3, 1.0], 0.17, 0.14),
    egg([0, 2.38, 1.2], [0.15, 0.15, 0.24]),
    egg([0, 2.3, 1.42], [0.12, 0.09, 0.16]),
    mirrored(ball([0.08, 2.5, 1.18], 0.05)),
  );
  part.add(
    'matte',
    sculpt(form, [-0.55, -0.6, -0.6], [0.55, 2.7, 1.7], pick(detail, 0.065, 0.1, 0.2), (x, y, z) =>
      y < 0.35 && z > 0.5
        ? '#d3dcc4'
        : hide('#5f8fa8', '#3f6a86', '#d3dcc4', -0.4, 4)(x, y * 1.3, z + y),
    ),
  );
  eyes(part, [0.12, 2.44, 1.3], 0.04, detail, '#2a1c10');
  return part;
}

const HORN = '#f3e4c0';

function hornedBody(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.2,
    egg([0, 1.05, 0], [0.72, 0.66, 1.05]),
    mirrored(limb([0.42, 0.9, 0.62], [0.48, 0.1, 0.66], 0.24, 0.17)),
    mirrored(limb([0.42, 0.9, -0.6], [0.48, 0.1, -0.62], 0.28, 0.18)),
    limb([0, 1.05, -0.8], [0, 0.55, -1.75], 0.34, 0.07),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-0.95, -0.05, -1.95],
      [0.95, 1.9, 1.2],
      pick(detail, 0.075, 0.12, 0.24),
      hide('#b5693f', '#83442a', '#ead2a0', 0.62, 6),
    ),
  );
  return part;
}

/** A frill, three horns and a beak. The neck is at the origin and it faces +Z. */
function hornedHead(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.12,
    egg([0, 0, 0.1], [0.36, 0.36, 0.4]),
    egg([0, -0.1, 0.52], [0.24, 0.24, 0.36]),
    limb([0, -0.1, 0.8], [0, -0.22, 0.95], 0.13, 0.05),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-0.5, -0.5, -0.45],
      [0.5, 0.5, 1.1],
      pick(detail, 0.055, 0.09, 0.18),
      (_x, y, z) => (z > 0.82 ? '#5d4a3a' : y < -0.2 ? '#ead2a0' : '#b5693f'),
    ),
  );
  // The frill is a dished fan with points along its edge.
  const fan = (u: number, v: number): Point => {
    const angle = (u - 0.5) * 3.9;
    const wide = 0.12 + v * (0.72 + 0.04 * Math.cos(u * Math.PI * 22));
    return [Math.sin(angle) * wide, Math.cos(angle) * wide * 0.95, -0.02 - v * 0.24 + v * v * 0.1];
  };
  const paint = (x: number, y: number): string => {
    const out = Math.hypot(x, y);
    return out > 0.7 ? '#f0c26a' : out > 0.42 && out < 0.56 ? '#e2503a' : '#c98048';
  };
  for (const flip of [false, true]) {
    part.add('matte', sheet(pick(detail, 44, 22, 9), pick(detail, 8, 4, 2), fan, !flip), {
      colour: paint,
    });
  }
  for (const side of [-1, 1]) {
    part.add('gloss', new ConeGeometry(0.065, 0.62, pick(detail, 12, 7, 4)).translate(0, 0.31, 0), {
      at: [side * 0.17, 0.22, 0.32],
      turn: [1.05, 0, -side * 0.18],
      colour: HORN,
    });
  }
  part.add('gloss', new ConeGeometry(0.06, 0.26, pick(detail, 12, 7, 4)).translate(0, 0.12, 0), {
    at: [0, 0.08, 0.76],
    turn: [0.5, 0, 0],
    colour: HORN,
  });
  eyes(part, [0.27, 0.06, 0.42], 0.045, detail);
  return part;
}

function hatchling(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.05,
    egg([0, 0.02, 0], [0.13, 0.17, 0.13]),
    egg([0, 0.26, 0.04], [0.125, 0.115, 0.135]),
    egg([0, 0.22, 0.17], [0.07, 0.05, 0.08]),
    mirrored(limb([0.1, 0.08, 0.05], [0.14, 0.02, 0.14], 0.03, 0.025)),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-0.22, -0.18, -0.2],
      [0.22, 0.42, 0.3],
      pick(detail, 0.032, 0.055, 0.1),
      (_x, y, z) =>
        z > 0.06 && y < 0.14 ? '#f2e6a8' : Math.sin(y * 34) > 0.7 ? '#4f9a58' : '#86c95e',
    ),
  );
  eyes(part, [0.09, 0.3, 0.12], 0.034, detail, '#fff7e0');
  return part;
}

/** An egg with a ragged top, so that it looks as though somebody has just climbed out. */
function brokenEgg(part: Part, [x, y, z]: Point, detail: Detail): void {
  const round = pick(detail, 22, 12, 7);
  const shell =
    (grow: number) =>
    (u: number, v: number): Point => {
      const angle = u * Math.PI * 2;
      const down = 0.95 + 0.1 * Math.abs(((u * 9) % 1) * 2 - 1);
      const polar = Math.PI - v * Math.PI * 0.55 * down;
      return [
        Math.sin(angle) * Math.sin(polar) * (0.23 + grow),
        0.3 + Math.cos(polar) * (0.3 + grow),
        Math.cos(angle) * Math.sin(polar) * (0.23 + grow),
      ];
    };
  const paint = (px: number, py: number, pz: number) =>
    Math.sin(px * 40) * Math.sin(py * 37 + 1) * Math.sin(pz * 39) > 0.35 ? '#c79a6a' : '#f6ead0';
  part.add('matte', sheet(round, pick(detail, 9, 5, 3), shell(0), true), {
    at: [x, y, z],
    colour: paint,
  });
  part.add('matte', sheet(round, pick(detail, 6, 4, 3), shell(-0.012)), {
    at: [x, y, z],
    colour: '#d8c8a4',
  });
}

function nest(part: Part, [x, z]: [number, number], radius: number, detail: Detail): void {
  part.add(
    'matte',
    new CylinderGeometry(radius * 0.8, radius * 1.1, 0.26, pick(detail, 20, 12, 7)),
    {
      at: [x, 0.14, z],
      colour: '#8f6f42',
    },
  );
  const count = pick(detail, 46, 18, 0);
  for (let twig = 0; twig < count; twig++) {
    const angle = twig * 2.4;
    const out = radius * (0.86 + 0.16 * Math.sin(twig * 5));
    part.box('wood', [0.6, 0.035, 0.045], {
      at: [x + Math.sin(angle) * out, 0.16 + (twig % 5) * 0.045, z + Math.cos(angle) * out],
      turn: [0.2 * Math.sin(twig), angle + 0.35 * Math.sin(twig * 3), 0.2 * Math.cos(twig * 2)],
      colour: twig % 3 ? '#a98152' : '#6f5232',
      vary: 0.2,
    });
  }
}

const DUCK = hide('#4f9a8a', '#2f6f6a', '#f0dca8', 1.0, 5);

function motherBody(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.16,
    egg([0, 1.2, 0], [0.42, 0.5, 0.7]),
    mirrored(limb([0.28, 1.05, -0.15], [0.32, 0.5, 0.1], 0.22, 0.12)),
    mirrored(limb([0.32, 0.5, 0.1], [0.32, 0.07, 0.02], 0.1, 0.09)),
    mirrored(limb([0.32, 0.06, 0], [0.32, 0.05, 0.22], 0.08, 0.06)),
    mirrored(limb([0.22, 1.1, 0.5], [0.3, 0.72, 0.62], 0.09, 0.06)),
    limb([0, 1.15, -0.5], [0, 0.85, -1.35], 0.26, 0.06),
  );
  part.add(
    'matte',
    sculpt(form, [-0.65, -0.03, -1.5], [0.65, 1.85, 0.85], pick(detail, 0.065, 0.1, 0.2), DUCK),
  );
  return part;
}

function motherNeck(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.09,
    limb([0, -0.35, -0.15], [0, 0.3, 0.2], 0.24, 0.14),
    egg([0, 0.42, 0.34], [0.14, 0.15, 0.2]),
    egg([0, 0.34, 0.58], [0.13, 0.055, 0.17]),
    limb([0, 0.5, 0.26], [0, 0.72, -0.12], 0.08, 0.04),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-0.35, -0.7, -0.5],
      [0.35, 0.9, 0.85],
      pick(detail, 0.055, 0.09, 0.18),
      (x, y, z) => (z > 0.5 ? '#e0a552' : y > 0.56 ? '#e2503a' : DUCK(x, y + 1.2, z)),
    ),
  );
  eyes(part, [0.115, 0.47, 0.4], 0.035, detail);
  return part;
}

const SAIL = '#d9764a';

function flyer(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.05,
    egg([0, 0, 0], [0.15, 0.14, 0.34]),
    limb([0, 0.05, 0.28], [0, 0.18, 0.5], 0.08, 0.06),
    egg([0, 0.22, 0.6], [0.075, 0.08, 0.13]),
    limb([0, 0.2, 0.68], [0, 0.1, 1.08], 0.05, 0.012),
    limb([0, 0.28, 0.56], [0, 0.46, 0.2], 0.045, 0.012),
    mirrored(limb([0.07, -0.06, -0.28], [0.1, -0.12, -0.62], 0.035, 0.02)),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-0.25, -0.25, -0.75],
      [0.25, 0.56, 1.15],
      pick(detail, 0.042, 0.07, 0.14),
      (_x, y, z) => (z > 0.72 ? '#f2c14e' : y > 0.32 ? '#e2503a' : y < -0.06 ? '#f0dcc0' : SAIL),
    ),
  );
  eyes(part, [0.062, 0.25, 0.64], 0.022, detail);
  return part;
}

/** One wing, from the shoulder at the origin out along `side`. */
function wing(side: 1 | -1, detail: Detail): Part {
  const part = new Part();
  const skin = (u: number, v: number): Point => {
    const lead = 0.12 + 0.3 * Math.sin(u * Math.PI * 0.8) - 0.35 * u ** 3;
    const trail =
      -0.42 * (1 - u) ** 0.7 - 0.12 * Math.abs(Math.sin(u * Math.PI * 3)) - 0.28 * u ** 3;
    return [
      side * u * 1.35,
      0.1 * Math.sin(u * Math.PI) - 0.05 * v * (1 - u),
      lead + (trail - lead) * v,
    ];
  };
  for (const flip of [false, true]) {
    part.add('cloth', sheet(pick(detail, 18, 9, 4), pick(detail, 5, 3, 1), skin, flip), {
      colour: (x, _y, z) => (z > 0.1 ? '#b8553a' : Math.abs(x) > 0.95 ? '#f2c14e' : SAIL),
    });
  }
  const edge = Array.from({ length: 6 }, (_, index) => skin(index / 5, 0));
  part.add('matte', tube(edge, 0.028, detail === 0 ? 1 : 2), { colour: '#8f3f2c' });
  return part;
}

function runner(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.05,
    egg([0, 0.42, 0], [0.11, 0.12, 0.22]),
    limb([0, 0.48, 0.15], [0, 0.68, 0.24], 0.055, 0.045),
    egg([0, 0.72, 0.31], [0.05, 0.05, 0.11]),
    limb([0, 0.42, -0.16], [0, 0.5, -0.62], 0.07, 0.015),
    limb([0.08, 0.38, 0], [0.09, 0.03, 0.14], 0.045, 0.028),
    limb([-0.08, 0.38, 0], [-0.09, 0.03, -0.14], 0.045, 0.028),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-0.2, -0.02, -0.7],
      [0.2, 0.82, 0.48],
      pick(detail, 0.034, 0.06, 0.12),
      (_x, y, z) =>
        Math.sin(z * 26) > 0.5 && y > 0.4 ? '#7a3f9a' : y < 0.36 ? '#e9d0f0' : '#b06ad0',
    ),
  );
  eyes(part, [0.045, 0.745, 0.34], 0.018, detail, '#fff7e0');
  return part;
}

/** Scattered plants, in the same places at every level of detail. */
function plants(part: Part, spots: readonly (readonly [number, number, number])[], detail: Detail) {
  const greens = ['#5d9a45', '#7bb352', '#46824a', '#90b850'];
  spots.forEach(([x, z, size], index) => {
    fern(part, [x, 0.02, z], size, greens[index % 4] as string, detail, 9 + (index % 3));
  });
}

function inside(detail: Detail): Part {
  const part = new Part();
  const [from, to] = [interior?.from, interior?.to] as [Point, Point];
  const cell = pick(detail, 0.55, 1.1, 3);
  // A sky at dusk is painted on the walls: gold low down, then rose, then deep blue.
  const sky = (_x: number, y: number): string =>
    y < 1.2 ? '#f6c98a' : y < 2 ? '#eda98c' : y < 2.8 ? '#b893b4' : y < 3.8 ? '#8f98cc' : '#7384bf';
  const earth = (x: number, _y: number, z: number): string =>
    bump(x * 1.6, 0, z * 1.6) > 0.15 ? '#8f9a5a' : '#a08a5e';
  room(
    part,
    [from[0], 0.03, from[2]],
    to,
    {
      floor: { material: 'matte', colour: earth },
      ceiling: { material: 'matte', colour: '#6574b0' },
      walls: { material: 'matte', colour: sky },
    },
    DOORS.map((at) => ({ side: 'front' as const, at, width: 2.2, top: 2.9 })),
    cell,
  );
  partitions(part, { ...motion, walls: motion.walls.slice(6) }, 'matte', sky, cell);
  rails(part, motion, detail, (_x, z) => z < 4, TRACK);

  // Hills behind treetops, on every wall that a rider sees.
  const views: [Point, number, number][] = [
    [[11.55, 0, -2.4], -Math.PI / 2, 12.2],
    [[-11.55, 0, -2.4], Math.PI / 2, 12.2],
    [[0, 0, -8.56], 0, 23],
    [[5.84, 0, -0.65], Math.PI / 2, 8.9],
    [[5.66, 0, -0.65], -Math.PI / 2, 8.9],
    [[-5.84, 0, -0.65], -Math.PI / 2, 8.9],
    [[-5.66, 0, -0.65], Math.PI / 2, 8.9],
    [[0, 0, 3.8], Math.PI, 11.3],
    [[7.4, 0, 3.8], Math.PI, 3],
    [[-7.4, 0, 3.8], Math.PI, 3],
  ];
  views.forEach(([[x, y, z], turn, long], index) => {
    const layers = [
      { low: 1.5, high: 2.9, bumps: 0.5, colour: '#7c93b0' },
      { low: 1.0, high: 2.0, bumps: 1, colour: '#6fa076' },
      { low: 0.5, high: 1.25, bumps: 2.4, colour: '#5a9260' },
    ];
    layers.forEach(({ low, high, bumps, colour }, layer) => {
      const out = 0.03 + layer * 0.05;
      part.add(
        'matte',
        skyline(
          long,
          low,
          high,
          Math.max(1, Math.round((bumps * long) / 3)),
          index + layer * 2,
          detail,
        ),
        {
          at: [x + Math.sin(turn) * out, y, z + Math.cos(turn) * out],
          turn: [0, turn, 0],
          colour,
        },
      );
    });
  });

  // The nest, with eggs that have hatched and some that have not.
  nest(part, [7.2, 1.5], 0.95, detail);
  for (const at of [
    [7.45, 0.26, 1.0],
    [6.75, 0.26, 1.35],
    [7.35, 0.26, 2.0],
  ] as Point[])
    brokenEgg(part, at, detail);
  for (const [x, z, lean] of [
    [7.1, 1.6, 0.5],
    [6.8, 1.9, -0.4],
    [7.75, 1.55, 0.3],
  ] as const) {
    part.add('matte', new SphereGeometry(1, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
      at: [x, 0.42, z],
      size: [0.19, 0.27, 0.19],
      turn: [lean, 0, lean],
      colour: (px, py, pz) =>
        Math.sin(px * 6) * Math.sin(py * 6 + 1) * Math.sin(pz * 6) > 0.3 ? '#8fb0a0' : '#eef0dc',
    });
  }
  part.join(motherBody(detail), { at: [6.62, 0.03, 3.0], turn: [0, 2.6, 0], size: 1 });

  part.join(hornedBody(detail), { at: [6.85, 0.03, -3.75], turn: [0, Math.PI / 2, 0] });
  part.join(longBody(detail), { at: [0.1, 0.02, -5.0], turn: [0, 0.3, 0], size: 0.98 });
  part.join(tyrantLegs(detail), { at: [-6.6, 0.03, 1.7], turn: [0, -Math.PI / 2, 0], size: 0.85 });

  // The lake, with ripples round the giant's legs, lilies and a bank of stones.
  part.add('gloss', new CylinderGeometry(1, 1, 0.04, pick(detail, 48, 24, 12)), {
    at: [0.1, 0.05, -4.9],
    size: [2.75, 1, 3.1],
    colour: '#3d8fa0',
  });
  if (detail < 2) {
    for (const [x, z, size] of [
      [-0.6, -3.9, 0.45],
      [0.95, -4.3, 0.45],
      [0.35, -6, 0.5],
      [0.9, -3, 0.35],
    ] as const) {
      part.add('gloss', new TorusGeometry(size, 0.02, 4, 26), {
        at: [x, 0.075, z],
        turn: [Math.PI / 2, 0, 0],
        colour: '#a8dfe4',
      });
    }
    for (let lily = 0; lily < 9; lily++) {
      const angle = lily * 0.75 + 0.2;
      const at: Point = [0.1 + Math.sin(angle) * 2.25, 0.085, -4.9 + Math.cos(angle) * 2.55];
      part.add('leaf', new CylinderGeometry(0.2, 0.2, 0.02, 12, 1, false, 0.3, 5.7), {
        at,
        turn: [0, lily * 1.3, 0],
        colour: '#6fae4a',
      });
      if (lily % 3 === 0)
        part.add('leaf', new ConeGeometry(0.09, 0.12, 8, 1, true), {
          at: [at[0], 0.15, at[2]],
          turn: [Math.PI, 0, 0],
          colour: '#ff9ac0',
        });
    }
  }
  const stones = pick(detail, 26, 20, 10);
  for (let stone = 0; stone < stones; stone++) {
    const angle = (stone / stones) * Math.PI * 2;
    const size = 0.2 + 0.1 * Math.sin(stone * 4.7);
    boulder(
      part,
      [0.1 + Math.sin(angle) * 2.85, 0, -4.9 + Math.cos(angle) * 3.2],
      [size * 1.3, size, size],
      '#94887a',
      detail === 0 ? 1 : 2,
      stone,
    );
  }

  // The volcano, with streams of lava down the side that faces the track.
  const cone = (angle: number, share: number): Point => {
    const wide =
      0.38 + 1.35 * (1 - share) ** 1.35 + 0.1 * Math.sin(angle * 5 + share * 4) * (1 - share);
    return [Math.sin(angle) * wide, share * 2.95, Math.cos(angle) * wide * 1.05];
  };
  part.add(
    'matte',
    faceted(
      sheet(
        pick(detail, 26, 16, 9),
        pick(detail, 9, 6, 3),
        (u, v) => cone(u * Math.PI * 2, 1 - v),
        true,
      ),
    ),
    {
      at: [-6.9, 0, -4.1],
      colour: (_x, y) => (y > 2.4 ? '#5a3d38' : y > 1.2 ? '#6d5048' : '#7d6456'),
    },
  );
  part.add('glow', new CylinderGeometry(0.36, 0.36, 0.05, pick(detail, 20, 12, 7)), {
    at: [-6.9, 2.8, -4.1],
    colour: '#ff9a2c',
  });
  for (const [turn, wide, end] of [
    [-1.9, 0.16, 0],
    [-1.45, 0.24, 0],
    [-0.95, 0.15, 0.25],
  ] as const) {
    part.add(
      'glow',
      sheet(
        4,
        pick(detail, 18, 10, 5),
        (u, v) => {
          const share = 1 - v * (1 - end);
          const angle =
            turn + 0.16 * Math.sin(v * 7 + turn) + ((u - 0.5) * wide * (1.4 - v * 0.4)) / (0.4 + v);
          const [x, y, z] = cone(angle, share);
          const lift = 1.05 + 0.03 * Math.sin(u * Math.PI);
          return [x * lift, y + 0.02, z * lift];
        },
        true,
      ),
      {
        at: [-6.9, 0.02, -4.1],
        colour: (x, _y, z) => (Math.sin(x * 14 + z * 9) > 0.55 ? '#ffd24a' : '#ff5a1c'),
      },
    );
  }
  part.add('glow', new CylinderGeometry(1, 1, 0.03, pick(detail, 26, 14, 8)), {
    at: [-8.4, 0.05, -3.8],
    size: [0.42, 1, 0.85],
    colour: '#ff6a20',
  });
  for (const [x, z, size] of [
    [-8.5, -2.75, 0.3],
    [-8.3, -5.1, 0.34],
    [-6.6, -1.75, 0.42],
    [-7.5, -1.9, 0.28],
  ] as const)
    boulder(part, [x, 0, z], [size * 1.2, size, size], '#5a4844', detail);

  // Bones of something's dinner.
  if (detail < 2) {
    for (let rib = 0; rib < 6; rib++) {
      part.add('matte', new TorusGeometry(0.3 - rib * 0.025, 0.022, 6, 12, Math.PI * 0.85), {
        at: [-8.45, 0.02, -0.2 + rib * 0.17],
        turn: [0, 0, 0.24],
        colour: '#efe4c8',
      });
    }
    bar(part, 'matte', [-8.45, 0.3, -0.35], [-8.45, 0.26, 0.85], 0.03, '#efe4c8', 1);
  }

  for (const [x, z, high, lean] of [
    [8.65, 3.2, 3.6, 0.35],
    [6.3, -0.4, 3.9, 0.4],
    [8.5, -5.4, 3.2, 0.3],
    [2.7, -7.7, 3.9, 0.35],
    [-2.8, -7.9, 3.7, 0.3],
    [-2.9, -1.2, 3.2, 0.45],
    [-8.4, 3.3, 3.5, 0.4],
    [-6.3, -7.9, 3.6, 0.3],
    [11.0, -7.9, 3.6, 0.3],
    [-11.1, -7.9, 3.4, 0.3],
    [0.4, 3.2, 3.5, 0.5],
  ] as const)
    palm(part, [x, 0, z], high, lean, detail === 0 ? 1 : 2);
  plants(
    part,
    [
      [8.75, 0.2, 0.6],
      [6.3, 0.35, 0.7],
      [8.6, 2.6, 0.5],
      [6.2, -5.2, 0.7],
      [6.15, -2.1, 0.6],
      [8.7, -5.0, 0.55],
      [2.9, -1.6, 0.6],
      [2.5, -7.9, 0.8],
      [-2.4, -7.8, 0.8],
      [-2.8, -2.0, 0.6],
      [-2.95, -5.8, 0.5],
      [2.9, 3.2, 0.7],
      [-1.4, 3.2, 0.8],
      [-3.4, 3.3, 0.6],
      [4.7, 3.4, 0.6],
      [-6.2, 0.2, 0.6],
      [-8.4, 2.9, 0.55],
      [-6.2, 3.2, 0.7],
      [-6.2, -5.6, 0.6],
      [11.2, 0.6, 0.55],
      [11.2, -3.4, 0.6],
      [11.2, -6.4, 0.7],
      [-11.2, -5.4, 0.7],
      [-11.2, -1.6, 0.6],
      [-11.2, 1.9, 0.55],
      [5.0, -8.1, 0.6],
      [-5.0, -8.1, 0.7],
      [8.4, -8.1, 0.7],
      [-8.8, -8.1, 0.7],
    ],
    detail,
  );
  for (const [x, z, long] of [
    [8.4, -1.0, 2.2],
    [6.4, 2.4, 1.8],
    [3.1, -2.8, 1.9],
    [-3, -3.4, 2.1],
    [-0.9, 2.9, 2.3],
    [2, 2.8, 1.7],
    [-8.3, -0.6, 1.9],
    [11, -4.8, 2.4],
    [-10.9, -3.6, 2.2],
  ] as const)
    vine(part, [x, 5.18, z], long, detail);
  return lightUp(part, LAMPS, AMBIENT);
}

/** An open jeep for four, facing -Z, painted like something with stripes. */
function car(detail: Detail): Part {
  const part = new Part();
  const [body, stripe] = ['#e8b23a', '#2d2a26'];
  const wheel = pick(detail, 22, 12, 7);
  part.add('matte', rounded([1.02, 0.18, 2.1], 0.04, detail), {
    at: [0, 0.3, 0],
    colour: '#2f2c2a',
  });
  part.add('gloss', rounded([1.3, 0.34, 1.42], 0.07, detail), {
    at: [0, 0.52, 0.36],
    colour: body,
  });
  // A bonnet that slopes to the front, and wings over the wheels.
  part.add('gloss', rounded([0.98, 0.3, 0.66], 0.07, detail), {
    at: [0, 0.62, -0.66],
    turn: [-0.08, 0, 0],
    colour: body,
  });
  part.add('gloss', rounded([1.08, 0.36, 0.1], 0.04, detail), {
    at: [0, 0.6, -1.0],
    colour: stripe,
  });
  part.add('metal', rounded([1.24, 0.12, 0.12], 0.04, detail), {
    at: [0, 0.38, -1.05],
    colour: PAINT.steel,
  });
  for (const x of [-0.57, 0.57]) {
    for (const z of [-0.68, 0.68]) {
      part.add('matte', new CylinderGeometry(0.27, 0.27, 0.2, wheel), {
        at: [x, 0.27, z],
        turn: [0, 0, Math.PI / 2],
        colour: '#24211f',
      });
      part.add('metal', new CylinderGeometry(0.14, 0.14, 0.215, wheel), {
        at: [x, 0.27, z],
        turn: [0, 0, Math.PI / 2],
        colour: '#d8cfc0',
      });
      if (detail === 0)
        for (let lug = 0; lug < 12; lug++) {
          const angle = (lug / 12) * Math.PI * 2;
          part.box('matte', [0.21, 0.05, 0.05], {
            at: [x, 0.27 + Math.cos(angle) * 0.262, z + Math.sin(angle) * 0.262],
            turn: [angle, 0, 0],
            colour: '#1b1917',
          });
        }
      part.add('gloss', rounded([0.2, 0.06, 0.66], 0.03, detail), {
        at: [x, 0.58, z],
        colour: stripe,
      });
    }
  }
  // Zebra stripes down both sides.
  if (detail < 2) {
    for (const side of [-1, 1]) {
      for (let each = 0; each < 5; each++) {
        part.add(
          'gloss',
          cutout(
            polygon([
              [-0.05, -0.14],
              [0.03, -0.14],
              [0.11, 0.02],
              [0.05, 0.15],
              [-0.02, 0.15],
              [0.02, 0.02],
            ]),
            0.012,
            detail,
          ),
          {
            at: [side * 0.652 - (side < 0 ? 0 : 0.006), 0.53, -0.18 + each * 0.27],
            turn: [0, (side * Math.PI) / 2, 0],
            colour: stripe,
          },
        );
      }
    }
  }
  for (const z of [-0.5, 0.4]) {
    part.add('cloth', rounded([1.08, 0.12, 0.46], 0.05, detail), {
      at: [0, 0.66, z],
      colour: '#7a4a2c',
    });
    part.add('cloth', rounded([1.08, 0.5, 0.1], 0.045, detail), {
      at: [0, 0.95, z + 0.26],
      turn: [0.12, 0, 0],
      colour: '#7a4a2c',
    });
  }
  part.box('gloss', [1.12, 0.3, 0.5], { at: [0, 0.55, -0.2], colour: body });
  // A roll bar behind each row, and a handrail in front of it.
  for (const [z, high] of [
    [-0.94, 1.02],
    [-0.06, 1.14],
  ] as const) {
    part.add(
      'metal',
      tube(
        [
          [-0.58, 0.62, z],
          [-0.56, high - 0.06, z],
          [-0.44, high, z],
          [0.44, high, z],
          [0.56, high - 0.06, z],
          [0.58, 0.62, z],
        ],
        0.026,
        detail,
      ),
      { colour: '#4a4742' },
    );
  }
  if (detail < 2) {
    for (const side of [-1, 1]) {
      part.add('bulb', new SphereGeometry(0.1, 14, 10), {
        at: [side * 0.32, 0.66, -1.05],
        size: [1, 1, 0.5],
        colour: '#fff0c0',
      });
      part.add('metal', new TorusGeometry(0.105, 0.018, 7, 18), {
        at: [side * 0.32, 0.66, -1.06],
        colour: PAINT.steel,
      });
      part.box('gloss', [0.1, 0.06, 0.03], { at: [side * 0.5, 0.6, 1.075], colour: '#d8342c' });
    }
    part.add('matte', new CylinderGeometry(0.24, 0.24, 0.14, 20), {
      at: [0, 0.68, 1.02],
      turn: [Math.PI / 2, 0, 0],
      colour: '#24211f',
    });
    part.add('metal', new CylinderGeometry(0.11, 0.11, 0.15, 16), {
      at: [0, 0.68, 1.025],
      turn: [Math.PI / 2, 0, 0],
      colour: '#d8cfc0',
    });
  }
  return part;
}

/** One leaf of a gate made of logs, wide enough to hide what is behind it. */
function gate(side: 1 | -1, detail: Detail): Part {
  const part = new Part();
  part.box('matte', [1.06, 2.7, 0.04], { at: [side * 0.54, 1.42, 0], colour: '#2f2318' });
  const logs = pick(detail, 6, 6, 3);
  for (let log = 0; log < logs; log++) {
    const wide = 1.08 / logs;
    const high = 2.78 + 0.08 * Math.sin(log * 4);
    part.add('wood', new CylinderGeometry(wide * 0.5, wide * 0.52, high, pick(detail, 9, 6, 4)), {
      at: [side * (log + 0.5) * wide, 0.06 + high / 2, 0],
      colour: LOG,
      vary: 0.18,
    });
  }
  if (detail === 2) return part;
  for (const face of [-1, 1]) {
    for (const y of [0.55, 2.3]) {
      bar(
        part,
        'wood',
        [side * 0.05, y, face * 0.12],
        [side * 1.05, y, face * 0.12],
        0.05,
        '#6f4a2c',
        1,
      );
      for (const x of [0.2, 0.86])
        part.add('cloth', new TorusGeometry(0.075, 0.02, 5, 10), {
          at: [side * x, y, face * 0.12],
          turn: [0, Math.PI / 2, 0],
          colour: '#c9a66b',
        });
    }
  }
  return part;
}

/** A tree trunk laid or stood as part of a gateway. */
const trunk = (part: Part, from: Point, to: Point, thick: number, detail: Detail): void =>
  void part.add(
    'wood',
    tube(
      [
        from,
        [(from[0] + to[0]) / 2 + 0.04, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2 + 0.05],
        to,
      ],
      thick,
      detail,
    ),
    { colour: LOG, vary: 0.14 },
  );

/** The rocky hill that hides the building, and everything in front of it. */
function outside(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [23.8, 0.1, 5], { at: [0, 0.03, 6.45], colour: '#a5936c' }, 1.2);
  darkness(part, [-11.68, 0.015, -8.7], [11.68, 5.3, FRONT - 0.03]);
  const tint = (base: string) => (x: number, y: number, z: number, normal: Vector3) =>
    normal.y > 0.62
      ? y > 5
        ? GRASS
        : MOSS
      : new Color(y > 3.4 + bump(x, 0, z) ? base : DARK_ROCK).multiplyScalar(
          1 + 0.22 * bump(x * 0.9 + z * 0.4, y * 2.6, z * 0.9),
        );
  // The front, with holes where the track goes through, and rocks piled round them.
  part.add(
    'matte',
    faceted(
      (() => {
        const face = pierced(
          [-11.8, 0],
          [11.8, 5.5],
          DOORS.map((x) => ({ from: [x - 1.12, 0] as const, to: [x + 1.12, 2.9] as const })),
          pick(detail, 0.55, 0.9, 2),
        );
        const position = face.getAttribute('position');
        for (let index = 0; index < position.count; index++) {
          const [x, y] = [position.getX(index), position.getY(index)];
          const door = Math.min(...DOORS.map((at) => Math.abs(x - at)));
          const calm = door < 1.6 && y < 3.4 ? 0 : 1;
          position.setZ(index, calm * (0.18 + 0.2 * bump(x * 1.8, y * 1.6, 0)));
        }
        return face;
      })(),
    ),
    { at: [0, 0, FRONT], colour: tint(ROCK) },
  );
  const [cols, rows] = [pick(detail, 26, 14, 6), pick(detail, 6, 4, 2)];
  const bulge = (a: number, y: number) => 0.18 * bump(a * 1.3, y * 1.6, 3) - 0.05 * y;
  part.add(
    'matte',
    rockFace(
      cols,
      rows,
      (u, v) => {
        const [x, y] = [(0.5 - u) * 23.8, (1 - v) * 5.7];
        return [x, y, -8.85 + 0.05 * y - bulge(x, y) * 0.5];
      },
      true,
    ),
    { colour: tint(ROCK) },
  );
  for (const side of [-1, 1]) {
    part.add(
      'matte',
      rockFace(
        Math.round(cols / 2),
        rows,
        (u, v) => {
          const [z, y] = [-8.85 + u * 13.1, (1 - v) * 5.7];
          return [side * (11.86 + bulge(z, y) * 0.5), y, z];
        },
        side < 0,
      ),
      { colour: tint(ROCK) },
    );
  }
  // The top is a rough hill, highest at the back and in the middle.
  const hill = (x: number, z: number): number => {
    const edge = Math.min(1, (11.9 - Math.abs(x)) / 2.4, (z + 8.9) / 1.6, (4.35 - z) / 1.6);
    const peak = 2.5 * Math.exp(-((x / 5) ** 2) - ((z + 3) / 4.4) ** 2);
    return 5.45 + Math.max(0, edge) * (0.55 + 0.4 * bump(x, 1, z) + peak);
  };
  part.add(
    'matte',
    rockFace(
      pick(detail, 34, 18, 8),
      pick(detail, 20, 10, 5),
      (u, v) => {
        const [x, z] = [(u - 0.5) * 23.7, -8.85 + v * 13.15];
        return [x, hill(x, z), z];
      },
      true,
    ),
    {
      colour: (x, y, z, normal) =>
        normal.y > 0.86
          ? bump(x * 2, 0, z * 2) > 0.1
            ? GRASS
            : '#83a04e'
          : y > 7
            ? ROCK
            : DARK_ROCK,
    },
  );

  for (const x of DOORS) {
    for (const side of [-1, 1]) {
      trunk(
        part,
        [x + side * 1.3, 0, FRONT + 0.3],
        [x + side * 1.22, 3.3, FRONT + 0.25],
        0.19,
        detail,
      );
      boulder(part, [x + side * 1.75, 0, FRONT + 0.35], [0.45, 0.6, 0.4], ROCK, detail);
      if (detail < 2) {
        // Torches beside each gateway.
        const at: Point = [x + side * 1.3, 2.35, FRONT + 0.56];
        bar(part, 'wood', [at[0], at[1] - 0.5, at[2] - 0.1], at, 0.04, '#5f3d22', 1);
        part.add(
          'bulb',
          lathe(
            [
              [0, 0],
              [0.09, 0.08],
              [0.06, 0.24],
              [0, 0.42],
            ],
            8,
          ),
          { at, colour: '#ff9a3c' },
        );
      }
    }
    trunk(part, [x - 1.75, 3.25, FRONT + 0.3], [x + 1.75, 3.35, FRONT + 0.3], 0.2, detail);
    trunk(part, [x - 1.5, 3.62, FRONT + 0.24], [x + 1.5, 3.6, FRONT + 0.24], 0.14, detail);
    if (detail < 2) {
      // A pair of great tusks over the way through.
      for (const side of [-1, 1]) {
        part.add(
          'gloss',
          tube(
            [
              [x + side * 0.95, 3.4, FRONT + 0.4],
              [x + side * 0.85, 3.1, FRONT + 0.75],
              [x + side * 0.45, 2.95, FRONT + 0.95],
            ],
            0.07,
            detail,
          ),
          { colour: '#f3e8cd' },
        );
      }
    }
  }

  // The hunter's head bursts out of the hill, over the name.
  const beast = new Part();
  beast.join(tyrant(detail), { at: [0, -0.95, -1.0] });
  beast.join(jaw(detail, 0.66, '#d9c98f', 0.15), { at: [0, -0.09, 0.22], turn: [0.5, 0, 0] });
  part.join(beast, { at: [0, 5.6, 3.5], size: 2.1, turn: [0.12, 0, 0] });
  for (let stone = 0; stone < 9; stone++) {
    const angle = (stone / 9) * Math.PI * 2;
    boulder(
      part,
      [Math.sin(angle) * 1.55, 5.0 + Math.cos(angle) * 1.15, FRONT + 0.1],
      [0.55, 0.5, 0.5],
      stone % 2 ? ROCK : DARK_ROCK,
      detail,
      stone * 2,
    );
  }

  // The name, on boards slung between two trunks.
  for (const x of [-3.9, 3.9])
    trunk(part, [x, 0, FRONT + 0.75], [x * 0.98, 4.6, FRONT + 0.7], 0.2, detail);
  part.box('wood', [7.4, 1.25, 0.14], { at: [0, 3.05, FRONT + 0.78], colour: '#6b452a' }, 0.6);
  for (const y of [2.42, 3.68])
    trunk(part, [-4.1, y, FRONT + 0.82], [4.1, y, FRONT + 0.82], 0.1, detail);
  part.join(
    lettering(
      'DINO VALLEY',
      { high: 0.86, stroke: 0.17, deep: 0.12, colour: '#ffcf5a', material: 'gloss' },
      detail,
    ),
    { at: [0, 2.62, FRONT + 0.87] },
  );
  for (let each = 0; each < 13; each++) {
    for (const y of [2.42, 3.68]) bulb(part, [-3.6 + each * 0.6, y, FRONT + 0.95], 0.06, detail);
  }
  if (detail < 2)
    for (const x of [-3.4, 3.4])
      rope(
        part,
        [
          [x, 3.7, FRONT + 0.8],
          [x * 1.05, 4.2, FRONT + 0.8],
          [x * 1.14, 4.5, FRONT + 0.72],
        ],
        0.035,
        detail,
      );

  outsideRails(part, motion, 3.7, detail, TRACK);
  station(
    part,
    { ways: WAYS, long: 12, from: 6.65, to: 8.05, front: 8.8, top: 0.44, planking: '#a37a4c' },
    detail,
  );
  const wood = { colour: '#94683f' };
  logFence(part, frontRuns(6, 8.0, WAYS), { ...wood, high: 1.4 }, detail);
  logFence(
    part,
    [
      ...frontRuns(11.8, 8.8, WAYS),
      [
        [11.8, 8.8],
        [11.8, 4.4],
      ],
      [
        [-11.8, 8.8],
        [-11.8, 4.4],
      ],
    ],
    wood,
    detail,
  );

  // Crags along the edges, so that the top of the hill is never a straight line.
  for (let crag = 0; crag < 34; crag++) {
    const share = crag / 34;
    const around = share * 3;
    const [x, z] =
      around < 1
        ? [-11.7 + around * 23.4, 4.0]
        : around < 1.5
          ? [11.7, 4 - (around - 1) * 25]
          : around < 2.5
            ? [11.7 - (around - 1.5) * 23.4, -8.6]
            : [-11.7, -8.6 + (around - 2.5) * 25];
    if (Math.abs(x) < 2.6 && z > 3) continue;
    const size = 0.75 + 0.5 * Math.sin(crag * 2.7) ** 2;
    boulder(
      part,
      [x * 0.985, 5.75, z * 0.985],
      [size * 1.15, size * 1.1, size * 0.62],
      crag % 3 ? ROCK : DARK_ROCK,
      detail,
      crag,
    );
  }
  // A waterfall down the front, into a pool among the stones.
  part.add(
    'gloss',
    sheet(
      pick(detail, 10, 6, 3),
      pick(detail, 14, 8, 3),
      (u, v) => [
        -6.7 + (u - 0.5) * (1.1 + v * 0.35) + 0.06 * Math.sin(v * 9),
        5.75 - v * 5.65,
        FRONT + 0.5 + 0.35 * Math.min(1, v * 4) ** 0.5 + 0.05 * Math.sin(u * 19 + v * 3),
      ],
      true,
    ),
    { colour: (x, y) => (Math.sin(x * 23 + y * 1.3) > 0.2 ? '#eefaff' : '#7cc7e2') },
  );
  part.add('gloss', new CylinderGeometry(1, 1, 0.05, pick(detail, 26, 14, 8)), {
    at: [-6.7, 0.1, 5.05],
    size: [1.15, 1, 0.42],
    colour: '#7cc7e2',
  });

  // Jungle at the corners, on the hill, and at the foot of the rock.
  for (const [x, y, z, high, lean] of [
    [-11, 0, 7.4, 4.6, 0.7],
    [11, 0, 7.4, 4.9, 0.7],
    [-7.3, 0, 7.9, 3.6, 0.6],
    [7.2, 0, 7.9, 3.8, 0.6],
    [-7.6, hill(-7.6, 1), 1, 4.2, 0.8],
    [7.9, hill(7.9, 0.6), 0.6, 4.0, 0.8],
    [-5.4, hill(-5.4, -5.6), -5.6, 4.4, 0.7],
    [5.2, hill(5.2, -6), -6, 4.2, 0.7],
    [9.6, hill(9.6, -6.4), -6.4, 3.8, 0.6],
    [-9.9, hill(-9.9, -5.2), -5.2, 3.9, 0.6],
  ] as const)
    palm(part, [x, y - 0.1, z], high, lean, detail);
  const greens = ['#5d9a45', '#7bb352', '#46824a'];
  const spots: [number, number, number, number][] = [
    [-7.9, 0.08, 7.2, 0.8],
    [-9.4, 0.08, 7.7, 1],
    [9.3, 0.08, 7.7, 1],
    [7.9, 0.08, 7.1, 0.8],
    [-5.4, 0.08, 4.8, 0.7],
    [6.6, 0.08, 4.8, 0.7],
    [-2.6, 0.08, 4.7, 0.6],
    [2.4, 0.08, 4.7, 0.7],
    [0.3, 0.08, 4.65, 0.6],
  ];
  for (let index = 0; index < 22; index++) {
    const [x, z] = [10 * Math.sin(index * 2.2), -2.6 + 5.4 * Math.sin(index * 1.37 + 1)];
    spots.push([x, hill(x, z) - 0.05, z, 0.8 + 0.3 * Math.sin(index)]);
  }
  spots.forEach(([x, y, z, size], index) =>
    fern(part, [x, y, z], size, greens[index % 3] as string, detail === 0 ? 1 : 2),
  );
  for (const [x, z, size] of [
    [-8.7, 7.9, 0.5],
    [8.5, 8, 0.55],
    [-10.2, 6.9, 0.7],
    [10.3, 6.9, 0.65],
    [-5.3, 4.7, 0.6],
    [5.4, 4.7, 0.65],
    [-7.6, 4.8, 0.8],
    [7.7, 4.8, 0.75],
    [-1.3, 4.6, 0.4],
    [1.4, 4.6, 0.45],
  ] as const)
    boulder(part, [x, 0.05, z], [size * 1.1, size, size * 0.8], ROCK, detail);
  for (const side of [-1, 1]) {
    lantern(part, [side * 6, 2.0, 8.0], 0.6, detail);
    bar(part, 'wood', [side * 6, 0, 8.0], [side * 6, 2.0, 8.0], 0.07, LOG, detail);
    for (const x of [2.4, 5.6, 7.8]) vine(part, [side * x, 5.5, FRONT + 0.55], 1.7, detail);
  }
  // A giant egg on the grass, big enough to be photographed with.
  part.add('matte', new SphereGeometry(1, pick(detail, 22, 12, 7), pick(detail, 16, 9, 5)), {
    at: [-9.9, 0.68, 8.0],
    size: [0.45, 0.62, 0.45],
    colour: (x, y, z) =>
      Math.sin(x * 7) * Math.sin(y * 7 + 1) * Math.sin(z * 7) > 0.28 ? '#6fa09a' : '#f2ead2',
  });
  return part;
}

function build(detail: Detail): Parts {
  const small: Detail = detail === 0 ? 1 : 2;
  const smoke = new Part();
  for (let puff = 0; puff < pick(detail, 9, 7, 4); puff++) {
    const angle = puff * 2.2;
    smoke.add(
      'cloth',
      new SphereGeometry(0.24 + puff * 0.03, pick(detail, 14, 9, 6), pick(detail, 10, 7, 4)),
      {
        at: [
          Math.sin(angle) * (0.12 + puff * 0.05),
          puff * 0.13,
          Math.cos(angle) * (0.12 + puff * 0.05),
        ],
        colour: puff < 3 ? '#c07a5a' : '#8d8288',
      },
    );
  }
  const tail = new Part();
  tail.add(
    'matte',
    tube(
      [
        [0, 0, 0.35],
        [0.05, -0.15, -0.4],
        [0.12, -0.7, -1.1],
      ],
      0.16,
      detail,
    ),
    { colour: '#5f8fa8' },
  );
  const calf = new Part();
  calf.join(hornedBody(small), { size: 0.5 });
  calf.join(hornedHead(small), { at: [0, 0.62, 0.48], size: 0.55 });
  return {
    static: outside(detail),
    inside: inside(detail),
    car: car(detail),
    'door-left': gate(1, detail),
    'door-right': gate(-1, detail),
    'inside-hatchling': lit(hatchling(detail), [7.2, 0.8, 1.4]),
    'inside-mother-neck': lit(motherNeck(detail), [6.75, 1.62, 2.75]),
    'inside-horned-head': lit(hornedHead(detail), [7.55, 1.3, -3.75]),
    'inside-horned-jaw': lit(jaw(small, 0.34, '#ead2a0', 0.13), [7.9, 1, -3.75]),
    'inside-calf': lit(calf, [7.9, 0, -1.5]),
    'inside-long-neck': lit(longNeck(detail), [0.4, 1.95, -3.9]),
    'inside-tail': lit(tail, [-0.2, 1.7, -6.9]),
    'inside-flyer': lit(flyer(detail), [0, 3.3, -2]),
    'inside-wing-left': lit(wing(-1, detail), [0, 3.4, -2]),
    'inside-wing-right': lit(wing(1, detail), [0, 3.4, -2]),
    'inside-ember': new Part().add(
      'glow',
      faceted(new SphereGeometry(0.11, pick(detail, 7, 6, 4), pick(detail, 5, 4, 3))),
      { colour: '#ff8a2c' },
    ),
    'inside-smoke': lit(smoke, [-6.9, 3.3, -4.1]),
    'inside-runner': lit(runner(detail), [-8, 0.5, -2.6]),
    'inside-tyrant': lit(new Part().join(tyrant(detail), { size: 0.85 }), [-7.2, 1.7, 1.7]),
    'inside-tyrant-jaw': lit(
      new Part().join(jaw(detail, 0.66, '#d9c98f', 0.15), { size: 0.85 }),
      [-7.8, 2, 1.7],
    ),
  };
}

export default { build, shading: 0.6 } satisfies ModelSource;
