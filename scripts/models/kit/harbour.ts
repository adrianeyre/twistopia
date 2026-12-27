import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { Point } from './coaster.ts';
import { bar, rounded, sheet, tube } from './fairground.ts';
import type { BirdLook, Plumage } from './hanging.ts';
import { birdHead, tailFan, wings } from './hanging.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { egg, sculpt } from './sculpt.ts';

/** Sea birds, sails, buoys and life rings, for Coasters by the sea. */

export const ALBATROSS: BirdLook = {
  crown: '#fbfaf5',
  face: '#d5dbe0',
  throat: '#ffffff',
  beak: '#f2b48c',
  beakTip: '#e08a5a',
  eye: '#2b3038',
  bill: 'long',
};
export const ALBATROSS_PLUMES: Plumage['colours'] = ['#2b3038', '#8d99a5', '#fbfaf5'];

/** A whole albatross that glides along -Z. Its wings are 3.4 m across at size 1. */
export function albatross(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sculpt(
      egg([0, 0, 0], [0.23, 0.21, 0.6]),
      [-0.3, -0.3, -0.7],
      [0.3, 0.3, 0.7],
      pick(detail, 0.05, 0.09, 0.17),
      (_x, _y, z) => (z > 0.45 ? '#d5dbe0' : '#fbfaf5'),
    ),
  );
  part.join(birdHead({ ...ALBATROSS, neck: [0, -0.06, 0.4], material: 'matte' }, detail), {
    at: [0, 0.07, -0.8],
    size: 0.78,
  });
  wings(
    part,
    {
      root: [0.14, 0.06, -0.26],
      tip: [1.7, 0.28, -0.05],
      arch: 0.16,
      chord: [0.5, 0.42],
      colours: ALBATROSS_PLUMES,
      material: 'matte',
      count: 13,
      fan: 0.9,
    },
    detail,
  );
  tailFan(
    part,
    [0, 0, 0.5],
    { long: 0.42, wide: 1, count: 5, colours: ['#d5dbe0', '#2b3038'] },
    detail,
  );
  return part;
}

/** A red and white life ring that faces +Z. */
export function lifeRing(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  turn: number,
  detail: Detail,
): void {
  const ring = new Part();
  for (let piece = 0; piece < 8; piece++) {
    const wide = piece % 2 ? 0.42 : 1.1;
    const start = Math.floor(piece / 2) * (Math.PI / 2) + (piece % 2 ? 1.1 : 0);
    ring.add(
      'gloss',
      new TorusGeometry(
        radius * 0.76,
        radius * 0.24,
        pick(detail, 10, 6, 4),
        pick(detail, 9, 5, 2),
        wide + 0.06,
      ),
      {
        turn: [0, 0, start],
        colour: piece % 2 ? '#d1423a' : '#fbfaf5',
      },
    );
  }
  part.join(ring, { at: [x, y, z], turn: [0, turn, 0] });
}

/** A buoy with a cage and a lamp on top. */
export function buoy(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  lean: number,
  detail: Detail,
): void {
  const whole = new Part();
  const sides = pick(detail, 18, 11, 7);
  whole.add('gloss', new CylinderGeometry(0.52, 0.42, 0.44, sides), { at: [0, 0.2, 0], colour });
  whole.add('gloss', new CylinderGeometry(0.5, 0.52, 0.1, sides), {
    at: [0, 0.46, 0],
    colour: '#fbfaf5',
  });
  for (let leg = 0; leg < 4; leg++) {
    const angle = (leg / 4) * Math.PI * 2 + 0.4;
    bar(
      whole,
      'metal',
      [Math.cos(angle) * 0.42, 0.5, Math.sin(angle) * 0.42],
      [Math.cos(angle) * 0.15, 1.35, Math.sin(angle) * 0.15],
      0.035,
      colour,
      detail,
    );
  }
  whole.add('gloss', new CylinderGeometry(0.2, 0.22, 0.09, sides), { at: [0, 1.36, 0], colour });
  whole.add('glow', new SphereGeometry(0.14, sides, 8), { at: [0, 1.5, 0], colour: '#ffe07a' });
  part.join(whole, { at: [x, y, z], turn: [lean, 0, lean * 0.7], size });
}

/** A square sail, full of wind that blows towards -Z. It hangs from a yard at the height given. */
export function squareSail(
  part: Part,
  [x, y, z]: Point,
  [top, foot, high]: Point,
  { cloth, stripe, belly = 0.9 }: { cloth: string; stripe?: string; belly?: number },
  detail: Detail,
): void {
  bar(part, 'wood', [x - top / 2 - 0.3, y, z], [x + top / 2 + 0.3, y, z], 0.09, '#7a5233', detail);
  const panels = stripe === undefined ? 1 : 7;
  for (let panel = 0; panel < panels; panel++)
    part.add(
      'cloth',
      sheet(
        pick(detail, panels > 1 ? 2 : 14, panels > 1 ? 2 : 7, panels > 1 ? 1 : 4),
        pick(detail, 12, 7, 3),
        (u, v): Point => {
          const across = (panel + u) / panels - 0.5;
          const wide = top + (foot - top) * v;
          const full =
            Math.sin(Math.PI * (0.08 + v * 0.86)) * (1 - (across * 1.7) ** 2 * 0.75) * belly;
          return [
            x + across * wide,
            y - 0.08 - v * high + (v > 0.95 ? 0.3 * (1 - (across * 2) ** 2) : 0),
            z - 0.1 - full,
          ];
        },
      ),
      { colour: stripe !== undefined && panel % 2 ? stripe : cloth },
    );
}

/** Rope ladders from the side of a ship up to a mast. */
export function ratlines(part: Part, foot: Point, top: Point, wide: number, detail: Detail): void {
  const ropes = 4;
  const at = (rope: number, up: number): Point => {
    const spread = (rope / (ropes - 1) - 0.5) * wide * (1 - up * 0.9);
    return [
      foot[0] + (top[0] - foot[0]) * up,
      foot[1] + (top[1] - foot[1]) * up,
      foot[2] + (top[2] - foot[2]) * up + spread,
    ];
  };
  for (let rope = 0; rope < ropes; rope++)
    bar(part, 'matte', at(rope, 0), at(rope, 1), 0.028, '#5d4c38', 2);
  const rungs = pick(detail, 16, 8, 0);
  for (let rung = 1; rung < rungs; rung++)
    bar(part, 'matte', at(0, rung / rungs), at(ropes - 1, rung / rungs), 0.018, '#7a664c', 2);
}

/** A wooden crate with a frame round every side. */
export function crate(
  part: Part,
  [x, y, z]: Point,
  size: number,
  turn: number,
  detail: Detail,
): void {
  const box = new Part();
  box.box('wood', [0.92, 0.92, 0.92], { at: [0, 0.5, 0], colour: '#a87c4c' });
  if (detail < 2)
    for (const a of [-0.44, 0.44])
      for (const b of [-0.44, 0.44]) {
        box.add('wood', rounded([0.13, 1, 0.13], 0.02, 1), { at: [a, 0.5, b], colour: '#7a5233' });
        box.add('wood', rounded([1, 0.13, 0.13], 0.02, 1), {
          at: [0, 0.5 + a, b],
          colour: '#7a5233',
        });
        box.add('wood', rounded([0.13, 0.13, 1], 0.02, 1), {
          at: [a, 0.5 + b, 0],
          colour: '#7a5233',
        });
      }
  part.join(box, { at: [x, y, z], turn: [0, turn, 0], size });
}

/** White foam where the sea meets something, as a ragged line along some points. */
export function foam(part: Part, points: readonly Point[], thick: number, detail: Detail): void {
  part.add('matte', tube(points, thick, detail === 0 ? 1 : 2), { colour: '#eef8fa' });
}
