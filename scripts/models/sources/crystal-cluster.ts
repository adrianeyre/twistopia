import { Color, CylinderGeometry } from 'three';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { boulder, faceted } from '../kit/scenery.ts';
import type { Point } from '../kit/shows.ts';
import { MOON_DUST, heap, rubble } from '../kit/zones.ts';

interface Crystal {
  readonly at: Point;
  readonly high: number;
  readonly wide: number;
  /** How far it leans towards +Z, and which way it is then turned. */
  readonly lean: number;
  readonly turn: number;
  readonly colours: readonly [foot: string, tip: string];
}

const VIOLET = ['#4b22b8', '#c9a2ff'] as const;
const CYAN = ['#0b5fa8', '#9af4ff'] as const;
const PINK = ['#a01a86', '#ffb0ec'] as const;

const CRYSTALS: readonly Crystal[] = [
  { at: [0, 0.1, -0.05], high: 2.45, wide: 0.27, lean: 0.06, turn: 0.4, colours: VIOLET },
  { at: [0.3, 0.1, 0.1], high: 1.75, wide: 0.2, lean: 0.3, turn: 1.2, colours: CYAN },
  { at: [-0.32, 0.1, 0.08], high: 1.95, wide: 0.21, lean: 0.27, turn: -1.1, colours: PINK },
  { at: [0.05, 0.1, 0.34], high: 1.25, wide: 0.17, lean: 0.42, turn: 0.1, colours: VIOLET },
  { at: [0.1, 0.1, -0.38], high: 1.5, wide: 0.18, lean: 0.34, turn: 2.9, colours: CYAN },
  { at: [-0.34, 0.1, -0.3], high: 1.1, wide: 0.15, lean: 0.5, turn: -2.4, colours: VIOLET },
  { at: [0.44, 0.1, -0.24], high: 1.05, wide: 0.15, lean: 0.55, turn: 1.9, colours: PINK },
  { at: [0.4, 0.08, 0.42], high: 0.8, wide: 0.12, lean: 0.6, turn: 0.8, colours: PINK },
  { at: [-0.32, 0.08, 0.45], high: 0.85, wide: 0.12, lean: 0.62, turn: -0.6, colours: CYAN },
  { at: [-0.62, 0.05, -0.02], high: 0.65, wide: 0.1, lean: 0.75, turn: -1.6, colours: CYAN },
  { at: [0.98, 0, 0.12], high: 0.5, wide: 0.085, lean: 0.2, turn: 1.4, colours: VIOLET },
  { at: [0.88, 0, 0.26], high: 0.32, wide: 0.065, lean: 0.35, turn: 0.6, colours: CYAN },
  { at: [-0.8, 0, 0.72], high: 0.42, wide: 0.075, lean: 0.25, turn: -0.8, colours: PINK },
];

/** One six-sided crystal. Each of its faces is a little lighter or darker than the next. */
function crystal(part: Part, { at, high, wide, lean, turn, colours }: Crystal, detail: Detail) {
  const [foot, tip] = colours.map((colour) => new Color(colour)) as [Color, Color];
  const single = new Part();
  const shaft = high * 0.76;
  const face = (x: number, z: number) =>
    0.8 + 0.3 * Math.abs(Math.sin(Math.atan2(z, x) * 1.5 + 0.7));
  const paint = (_x: number, y: number, _z: number, normal: { x: number; z: number }) =>
    foot
      .clone()
      .lerp(tip, Math.min(1, Math.max(0, y / high)) ** 1.25)
      .multiplyScalar(face(normal.x, normal.z));
  const pieces = pick(detail, 5, 3, 1);
  single.add('glow', faceted(new CylinderGeometry(wide, wide * 0.8, shaft, 6, pieces, true)), {
    at: [0, shaft / 2, 0],
    colour: paint,
  });
  // The point is off to one side, as it is on a real crystal.
  const peak = faceted(new CylinderGeometry(0.001, wide, high - shaft, 6, 1, true));
  const place = peak.getAttribute('position');
  for (let index = 0; index < place.count; index++)
    if (place.getY(index) > 0) place.setX(index, place.getX(index) + wide * 0.25);
  peak.computeVertexNormals();
  single.add('glow', peak, { at: [0, shaft + (high - shaft) / 2, 0], colour: paint });
  if (detail === 0) {
    // Bright edges where two faces meet.
    for (let edge = 0; edge < 6; edge++) {
      const angle = (edge / 6) * Math.PI * 2;
      single.add('glow', new CylinderGeometry(wide * 0.03, wide * 0.03, shaft, 4, 1, true), {
        at: [Math.sin(angle) * wide * 0.9, shaft / 2, Math.cos(angle) * wide * 0.9],
        turn: [(Math.cos(angle) * wide * 0.2) / shaft, 0, (-Math.sin(angle) * wide * 0.2) / shaft],
        colour: colours[1],
      });
    }
  }
  const leaning = new Part().join(single, { turn: [lean, 0, 0] });
  part.join(leaning, { at, turn: [0, turn, 0] });
}

function cluster(detail: Detail): Part {
  const part = new Part();
  heap(part, [1.32, 0.16, 1.26], MOON_DUST, detail);
  for (const [at, size] of [
    [
      [0, 0, -0.1],
      [0.72, 0.36, 0.66],
    ],
    [
      [0.5, 0, 0.36],
      [0.4, 0.26, 0.36],
    ],
    [
      [-0.52, 0, 0.24],
      [0.42, 0.3, 0.4],
    ],
    [
      [0.42, 0, -0.5],
      [0.36, 0.24, 0.32],
    ],
    [
      [-0.4, 0, -0.52],
      [0.34, 0.25, 0.36],
    ],
  ] as const)
    boulder(part, [...at], [...size], '#6c6585', detail);
  for (const one of CRYSTALS) if (detail < 2 || one.high > 0.6) crystal(part, one, detail);
  rubble(
    part,
    [
      [0.7, 0.85, 0.09],
      [0.3, 1.06, 0.06],
      [-1.05, 0.2, 0.1],
      [-0.9, -0.62, 0.07],
      [0.98, -0.5, 0.1],
      [0.05, -1.05, 0.08],
    ],
    ['#8d88a2', '#77718e'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: cluster(detail) }),
  shading: 0.4,
} satisfies ModelSource;
