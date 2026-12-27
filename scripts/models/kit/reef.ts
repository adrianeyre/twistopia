import { CylinderGeometry, SphereGeometry } from 'three';
import type { BufferGeometry } from 'three';
import { cutout, polygon, smooth } from './buildings.ts';
import type { Point } from './coaster.ts';
import { bar, lathe, sheet, tube } from './fairground.ts';
import { Part, between, pick } from './part.ts';
import type { Detail } from './part.ts';
import { sweep } from './plants.ts';
import { blend, carve, egg, limb, mirrored, sculpt } from './sculpt.ts';
import { lumps } from './wild.ts';

/** Corals, shells, fish and rays, for Coasters that fly over the sea bed. */

export interface RayWings {
  /** Where the wings start and end along the body. */
  readonly front: number;
  readonly back: number;
  readonly y: number;
  readonly span: number;
  /** How far back the tips are, and how high. */
  readonly tip: readonly [number, number];
  readonly thick: number;
  readonly top: string;
  readonly edge: string;
  readonly belly: string;
  readonly spots: string;
}

/** The broad wings of a ray, smooth above and pale below. */
export function rayWings(part: Part, look: RayWings, detail: Detail): void {
  const { front, back, y, span, tip, thick, top, edge, belly, spots } = look;
  const [across, along] = [pick(detail, 18, 9, 5), pick(detail, 14, 7, 3)];
  const at =
    (side: number, face: number) =>
    (u: number, v: number): Point => {
      const lead = front + (tip[0] - front) * u ** 1.5;
      const trail = back + (tip[0] + 0.05 - back) * Math.sin((u * Math.PI) / 2) ** 0.8;
      const lift = y + tip[1] * u ** 2 - 0.12 * Math.sin(Math.PI * u) * Math.sign(tip[1] || 1);
      const body = thick * (1 - u) ** 1.3 * Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.03)) ** 0.7;
      return [side * u * span, lift + face * (body / 2 + 0.006), lead + (trail - lead) * v];
    };
  for (const side of [-1, 1])
    for (const face of [1, -1])
      part.add('gloss', sheet(across, along, at(side, face), side * face < 0), {
        colour: (x, _y, z) => {
          const out = Math.abs(x) / span;
          if (face < 0) return out > 0.86 ? edge : belly;
          const spot = Math.sin(x * 17 + z * 3) * Math.sin(z * 15 - x * 4);
          if (out > 0.9) return edge;
          return spot > 0.72 && out > 0.18 ? spots : top;
        },
      });
}

/** The front of a manta: a wide mouth, eyes at the sides, and the two fins that guide its food in. */
export function mantaHead(
  { top, belly, edge }: { top: string; belly: string; edge: string },
  detail: Detail,
): Part {
  const part = new Part();
  const form = carve(
    0.05,
    blend(
      0.12,
      egg([0, 0, 0.1], [0.62, 0.2, 0.62]),
      egg([0, 0.02, -0.3], [0.5, 0.17, 0.26]),
      mirrored(egg([0.52, 0.03, -0.26], [0.13, 0.12, 0.16])),
    ),
    egg([0, -0.045, -0.62], [0.36, 0.075, 0.26]),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.8, -0.32, -0.72],
      [0.8, 0.34, 0.86],
      pick(detail, 0.045, 0.075, 0.15),
      (x, y, z) => {
        if (z < -0.36 && Math.abs(x) < 0.33 && Math.abs(y + 0.045) < 0.055) return '#1d2c40';
        return y < -0.05
          ? belly
          : Math.abs(x) > 0.2 && z > 0.1 && z < 0.42 && y > 0.05
            ? edge
            : top;
      },
    ),
  );
  for (const side of [-1, 1]) {
    // Each fin is rolled up like a scroll as it swims.
    part.add(
      'gloss',
      sweep({
        path: [
          [side * 0.42, 0, -0.42],
          [side * 0.47, -0.02, -0.72],
          [side * 0.4, -0.06, -0.96],
          [side * 0.27, -0.1, -1.04],
        ],
        rows: pick(detail, 14, 7, 3),
        sides: pick(detail, 10, 6, 4),
        radius: (along, index) => 0.11 * (1 - along * 0.62) * (index % 2 ? 1 : 0.85),
      }),
      { colour: (x) => (Math.abs(x) < 0.34 ? belly : top) },
    );
    part.add('gloss', new SphereGeometry(0.075, pick(detail, 16, 9, 5), pick(detail, 12, 7, 4)), {
      at: [side * 0.6, 0.06, -0.33],
      colour: '#f4fbff',
    });
    part.add('gloss', new SphereGeometry(0.048, 12, 9), {
      at: [side * 0.645, 0.065, -0.36],
      colour: '#101820',
    });
    if (detail === 2) continue;
    part.add('glow', new SphereGeometry(0.014, 6, 5), {
      at: [side * 0.68, 0.09, -0.385],
      colour: '#ffffff',
    });
    // Gills under the body.
    for (let gill = 0; gill < 4; gill++)
      part.box('gloss', [0.17, 0.012, 0.022], {
        at: [side * 0.27, -0.178 + gill * 0.004, 0.02 + gill * 0.09],
        turn: [0, side * 0.35, 0],
        colour: '#8fb0bd',
      });
  }
  return part;
}

/** A coral like a small tree, with round tips. */
export function staghorn(
  part: Part,
  [x, y, z]: Point,
  high: number,
  colour: string,
  tip: string,
  detail: Detail,
  start = 0,
): void {
  const grow = (
    from: Point,
    angle: number,
    lift: number,
    long: number,
    thick: number,
    depth: number,
  ): void => {
    const to: Point = [
      from[0] + Math.cos(angle) * Math.cos(lift) * long,
      from[1] + Math.sin(lift) * long,
      from[2] + Math.sin(angle) * Math.cos(lift) * long,
    ];
    const { length, ...place } = between(from, to);
    part.add(
      'matte',
      new CylinderGeometry(thick * 0.9, thick, length, pick(detail, 7, 5, 3), 1, true),
      {
        ...place,
        colour: depth > 1 ? tip : colour,
      },
    );
    part.add(
      'matte',
      new SphereGeometry(thick * 1.12, pick(detail, 7, 5, 4), pick(detail, 5, 3, 2)),
      { at: to, colour: depth > 1 ? tip : colour },
    );
    if (depth >= pick(detail, 3, 2, 1)) return;
    const count = depth === 0 ? 4 : 3;
    for (let child = 0; child < count; child++)
      grow(
        to,
        start + angle + (child / count) * Math.PI * 2 + depth,
        0.95 - depth * 0.12 + 0.2 * Math.sin(child * 3 + start),
        long * 0.72,
        thick * 0.72,
        depth + 1,
      );
  };
  grow([x, y - 0.1, z], start, 1.5, high * 0.36, high * 0.075, 0);
}

/** A flat fan of coral, with a net of thin branches. It faces +Z before it is turned. */
export function seaFan(
  part: Part,
  [x, y, z]: Point,
  size: number,
  turn: number,
  colour: string,
  detail: Detail,
): void {
  const fan = new Part();
  const arms = pick(detail, 9, 7, 0);
  for (let arm = 0; arm < arms; arm++) {
    const lean = (arm / (arms - 1) - 0.5) * 2.1;
    const long = 1 - 0.16 * Math.abs(lean);
    const end = (share: number): Point => [
      Math.sin(lean * (0.5 + share * 0.5)) * long * share,
      0.1 + Math.cos(lean * share) * long * share,
      0.05 * Math.sin(share * 4 + arm),
    ];
    fan.add('matte', tube([[0, 0, 0], end(0.4), end(0.72), end(1)], 0.024, detail === 0 ? 1 : 2), {
      colour,
    });
    if (detail === 2) continue;
    for (const share of [0.35, 0.52, 0.68, 0.84])
      for (const side of [-1, 1]) {
        const from = end(share);
        const swing = lean + side * 0.75;
        bar(
          fan,
          'matte',
          from,
          [from[0] + Math.sin(swing) * 0.2, from[1] + Math.cos(swing) * 0.2, from[2]],
          0.011,
          colour,
          1,
        );
      }
  }
  fan.add(
    'cloth',
    cutout(
      smooth([
        [0, 0.05],
        [0.55, 0.3],
        [0.86, 0.75],
        [0.5, 1.02],
        [0, 1.1],
        [-0.5, 1.02],
        [-0.86, 0.75],
        [-0.55, 0.3],
      ]),
      0.008,
      detail,
    ),
    { colour, size: [0.94, 0.94, 1] },
  );
  part.join(fan, { at: [x, y, z], turn: [0, turn, 0], size });
}

/** Hollow tubes of sponge, growing in a bunch. */
export function sponge(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  detail: Detail,
  count = 6,
): void {
  for (let index = 0; index < count; index++) {
    const angle = index * 2.4;
    const out = index === 0 ? 0 : 0.26 + (index % 2) * 0.1;
    const high = 0.6 + ((index * 5) % 7) * 0.12;
    part.add(
      'matte',
      lathe(
        [
          [0.13, 0],
          [0.11, high * 0.4],
          [0.16, high * 0.85],
          [0.17, high * 0.9],
          [0.18, high],
          [0.12, high],
          [0.09, high * 0.7],
          [0, high * 0.66],
        ],
        pick(detail, 14, 9, 5),
      ),
      {
        at: [x + Math.cos(angle) * out * size, y, z + Math.sin(angle) * out * size],
        turn: [Math.sin(angle) * 0.24, 0, -Math.cos(angle) * 0.24],
        size,
        colour: (_x, py) => (py > y + high * size * 0.86 ? '#ffe9b8' : colour),
        vary: 0.08,
      },
    );
  }
}

/** A round coral with winding grooves, like a brain. */
export function brainCoral(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  colour: string,
  groove: string,
  detail: Detail,
): void {
  const wave = (px: number, py: number, pz: number) =>
    Math.sin(px * 9 + 2.2 * Math.sin(pz * 5)) * Math.cos(pz * 6 + 1.8 * Math.sin(py * 7 + px * 3));
  part.add(
    'matte',
    sculpt(
      (px, py, pz) =>
        Math.hypot(px, py * 1.25, pz) - 0.93 - (detail === 2 ? 0 : 0.035 * wave(px, py, pz)),
      [-1.1, -0.15, -1.1],
      [1.1, 0.95, 1.1],
      pick(detail, 0.12, 0.18, 0.4),
      (px, py, pz) => (wave(px, py, pz) > -0.05 ? colour : groove),
    ),
    { at: [x, y, z], size: radius },
  );
}

/** Soft arms that wave about, each with a light at its end. */
export function anemone(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  tip: string,
  detail: Detail,
): void {
  part.add(
    'matte',
    lathe(
      [
        [0.3, 0],
        [0.24, 0.2],
        [0.34, 0.36],
        [0, 0.4],
      ],
      pick(detail, 16, 9, 6),
    ),
    { at: [x, y, z], size, colour },
  );
  const arms = pick(detail, 26, 13, 4);
  for (let arm = 0; arm < arms; arm++) {
    const angle = arm * 2.4;
    const out = 0.08 + 0.26 * Math.sqrt(arm / arms);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const end: Point = [
      x + cos * (out * 1.9 + 0.05) * size,
      y + (0.92 - out * 0.7) * size,
      z + sin * (out * 1.9 + 0.05) * size,
    ];
    part.add(
      'matte',
      tube(
        [
          [x + cos * out * size, y + 0.34 * size, z + sin * out * size],
          [x + cos * out * 1.4 * size, y + 0.65 * size, z + sin * out * 1.4 * size],
          end,
        ],
        0.038 * size,
        2,
      ),
      { colour },
    );
    part.add('glow', new SphereGeometry(0.055 * size, 7, 5), { at: end, colour: tip });
  }
}

/** A long ribbon of weed that sways up from the sea bed. */
export function kelp(part: Part, [x, y, z]: Point, high: number, detail: Detail, start = 0): void {
  const path = Array.from({ length: 7 }, (_, index): Point => {
    const up = index / 6;
    return [
      x + Math.sin(start + up * 5) * 0.28 * up,
      y + up * high,
      z + Math.cos(start + up * 4) * 0.24 * up,
    ];
  });
  part.add('leaf', tube(path, 0.035, detail), { colour: '#6f8f35' });
  const leaves = Math.round(high * pick(detail, 4.2, 2.4, 0.8));
  for (let leaf = 0; leaf < leaves; leaf++) {
    const up = (leaf + 0.6) / leaves;
    const place = up * 5.99;
    const [a, b] = [path[Math.floor(place)], path[Math.floor(place) + 1]] as [Point, Point];
    const mix = place % 1;
    const angle = leaf * 2.4 + start;
    const long = 1 - up * 0.4;
    part.add(
      'cloth',
      sheet(2, pick(detail, 3, 2, 1), (u, v): Point => [
        (u - 0.5) * 0.3 * Math.sin(Math.PI * (0.1 + v * 0.88)),
        v * long * 0.42 - v * v * 0.2,
        v * long,
      ]),
      {
        at: [a[0] + (b[0] - a[0]) * mix, a[1] + (b[1] - a[1]) * mix, a[2] + (b[2] - a[2]) * mix],
        turn: [0, angle, 0],
        colour: leaf % 2 ? '#7fa03c' : '#5f8a3a',
      },
    );
  }
}

/** A fish that swims along -Z, half a metre long, with stripes. */
export function fish(back: string, stripe: string, detail: Detail): Part {
  const part = new Part();
  part.add('gloss', new SphereGeometry(0.25, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
    size: [0.42, 0.72, 1],
    colour: (_x, _y, z) => (Math.abs(((z + 0.4) * 6) % 1.4) < 0.45 ? stripe : back),
  });
  const tail = polygon([
    [0, 0.03],
    [0.2, 0.17],
    [0.15, 0],
    [0.2, -0.17],
    [0, -0.03],
  ]);
  part.add('cloth', cutout(tail, 0.012, detail), {
    at: [0, 0, 0.22],
    turn: [0, -Math.PI / 2, 0],
    colour: back,
  });
  part.add(
    'cloth',
    cutout(
      polygon([
        [-0.16, 0],
        [0.02, 0.15],
        [0.16, 0.1],
        [0.13, 0],
      ]),
      0.012,
      detail,
    ),
    { at: [0, 0.15, 0], turn: [0, -Math.PI / 2, 0], colour: stripe },
  );
  if (detail < 2)
    for (const side of [-1, 1]) {
      part.add('gloss', new SphereGeometry(0.035, 9, 7), {
        at: [side * 0.075, 0.04, -0.16],
        colour: '#ffffff',
      });
      part.add('gloss', new SphereGeometry(0.019, 7, 5), {
        at: [side * 0.098, 0.04, -0.17],
        colour: '#14181c',
      });
    }
  return part;
}

/** Fish that swim round together, each held up by a thin steel rod. */
export function shoal(
  part: Part,
  spots: readonly (readonly [Point, number])[],
  look: readonly [string, string],
  size: number,
  detail: Detail,
): void {
  spots.forEach(([[x, y, z], turn], index) => {
    if (detail === 2 && index % 2) return;
    part.join(fish(...look, detail === 0 ? 1 : 2), {
      at: [x, y, z],
      turn: [0.1 * Math.sin(index), turn, 0],
      size,
    });
    bar(part, 'metal', [x, 0, z], [x, y - 0.12 * size, z], 0.022, '#8fb6c2', 2);
  });
}

/** Half a clam shell with deep ribs. It opens towards -Z from its hinge at the origin. */
export function clam(
  part: Part,
  at: Point,
  size: number,
  turn: number,
  colour: string,
  detail: Detail,
  open = 0.7,
): void {
  const shell = new Part();
  for (const half of [0, 1]) {
    const lid = new Part();
    const ribs = 7;
    const shape =
      (face: number) =>
      (u: number, v: number): Point => {
        const angle = (u - 0.5) * 2.5;
        const wave = 0.06 * Math.cos(u * ribs * Math.PI * 2) * v;
        const out = v * (0.62 + wave * 0.7);
        return [
          Math.sin(angle) * out,
          0.26 * Math.sin(Math.PI * Math.min(1, v * 0.62 + 0.06)) +
            wave * 0.8 +
            face * 0.02 -
            0.2 * v * v,
          -Math.cos(angle) * out,
        ];
      };
    for (const face of [1, -1])
      lid.add(
        'gloss',
        sheet(pick(detail, 42, 22, 10), pick(detail, 7, 4, 2), shape(face), face > 0),
        { colour: face > 0 ? (_x, _y, z) => (z < -0.46 ? '#fff4e4' : colour) : '#ffe3dc' },
      );
    shell.join(
      lid,
      half ? { turn: [open, 0, 0], at: [0, 0.03, 0] } : { turn: [0, 0, Math.PI], at: [0, 0.2, 0] },
    );
  }
  shell.add('glow', new SphereGeometry(0.13, pick(detail, 18, 10, 6), pick(detail, 14, 8, 5)), {
    at: [0, 0.23, -0.36],
    colour: '#fff6ea',
  });
  part.join(shell, { at, turn: [0, turn, 0], size });
}

/** A starfish that lies flat, or sticks to a wall that faces +Y before it is turned. */
export function starfish(
  part: Part,
  at: Point,
  size: number,
  colour: string,
  detail: Detail,
  turn: Point = [0, 0, 0],
): void {
  const shape = blend(
    0.1,
    ...Array.from({ length: 5 }, (_, index) => {
      const angle = (index / 5) * Math.PI * 2;
      return limb([0, 0.04, 0], [Math.cos(angle) * 0.42, 0.02, Math.sin(angle) * 0.42], 0.13, 0.05);
    }),
  );
  part.add(
    'matte',
    sculpt(
      shape,
      [-0.56, -0.12, -0.56],
      [0.56, 0.24, 0.56],
      pick(detail, 0.05, 0.09, 0.2),
      (x, _y, z) => (Math.sin(x * 40) * Math.sin(z * 40) > 0.55 ? '#ffe2b0' : colour),
    ),
    { at, turn, size },
  );
}

/** A turtle that swims along -Z, 1.6 m long. */
export function turtle(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    sculpt(
      egg([0, 0, 0], [0.55, 0.3, 0.68]),
      [-0.7, -0.4, -0.8],
      [0.7, 0.4, 0.8],
      pick(detail, 0.065, 0.1, 0.24),
      (x, y, z) => {
        if (y < -0.04) return '#efe0a8';
        const lines = Math.min(
          Math.abs(Math.sin(z * 6.4)),
          Math.abs(Math.sin(x * 7 + (Math.floor((z * 6.4) / Math.PI) % 2 ? 1.57 : 0))),
        );
        return lines < 0.17 ? '#d9b96a' : lumps(x, y, z, 0.2) > 0 ? '#7a5a34' : '#8f6b3e';
      },
    ),
  );
  part.add(
    'skin',
    sculpt(
      blend(
        0.06,
        egg([0, 0.04, -0.92], [0.15, 0.14, 0.19]),
        limb([0, -0.03, -0.55], [0, 0.02, -0.85], 0.13, 0.11),
      ),
      [-0.24, -0.22, -1.2],
      [0.24, 0.26, -0.4],
      pick(detail, 0.04, 0.07, 0.14),
      (x, y, z) =>
        Math.sin(x * 40) * Math.sin(z * 34) > 0.35 ? '#5f8f5a' : y < -0.04 ? '#e3e0a8' : '#86b06c',
    ),
  );
  for (const side of [-1, 1]) {
    const fin = (from: Point, to: Point, wide: number) =>
      part.add(
        'skin',
        sculpt(
          blend(
            0.03,
            limb(
              from,
              [(from[0] + to[0]) / 2, from[1] + 0.05, (from[2] + to[2]) / 2 - 0.04],
              wide,
              wide * 0.9,
            ),
            limb(
              [(from[0] + to[0]) / 2, from[1] + 0.05, (from[2] + to[2]) / 2 - 0.04],
              to,
              wide * 0.9,
              wide * 0.3,
            ),
          ),
          [Math.min(from[0], to[0]) - 0.25, -0.35, Math.min(from[2], to[2]) - 0.25],
          [Math.max(from[0], to[0]) + 0.25, 0.45, Math.max(from[2], to[2]) + 0.25],
          pick(detail, 0.05, 0.08, 0.16),
          (x, _y, z) => (Math.sin(x * 24) * Math.sin(z * 24) > 0.2 ? '#5f8f5a' : '#86b06c'),
        ),
        { size: [1, 0.55, 1] },
      );
    fin([side * 0.42, -0.06, -0.4], [side * 1.12, 0.12, 0.02], 0.15);
    fin([side * 0.34, -0.06, 0.5], [side * 0.62, -0.06, 0.92], 0.11);
    part.add('gloss', new SphereGeometry(0.035, 9, 7), {
      at: [side * 0.125, 0.08, -1],
      colour: '#15191a',
    });
  }
  return part;
}

/** Rock from the sea bed, bent over into an arch along X. Its feet are at -reach and +reach. */
export function rockArch(
  reach: number,
  high: number,
  thick: number,
  colours: readonly [string, string],
  detail: Detail,
): BufferGeometry {
  const steps = 7;
  const at = (share: number): Point => [
    Math.cos(Math.PI * (1 - share)) * reach,
    Math.sin(Math.PI * share) ** 0.75 * high,
    0.5 * Math.sin(share * 9),
  ];
  const forms = Array.from({ length: steps }, (_, index) =>
    limb(
      at(index / steps),
      at((index + 1) / steps),
      thick * (1.5 - Math.sin((Math.PI * index) / steps) * 0.65),
      thick * (1.5 - Math.sin((Math.PI * (index + 1)) / steps) * 0.65),
    ),
  );
  const whole = blend(0.5, ...forms);
  const out = reach + thick * 2;
  return sculpt(
    (x, y, z) => whole(x, y, z) + lumps(x, y, z, 0.9) * 0.18 + lumps(z, x, y, 0.35) * 0.07,
    [-out, -0.4, -thick * 2.6],
    [out, high + thick * 2, thick * 2.6],
    pick(detail, 0.23, 0.36, 0.9),
    (x, y, z) => (lumps(x, y, z, 0.6) > 0.15 ? colours[1] : colours[0]),
  );
}
