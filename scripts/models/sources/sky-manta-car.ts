import { ConeGeometry } from 'three';
import { rounded, tube } from '../kit/fairground.ts';
import { flyingBeds } from '../kit/hanging.ts';
import type { HangingLook } from '../kit/hanging.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { mantaHead, rayWings } from '../kit/reef.ts';
import type { RayWings } from '../kit/reef.ts';

/** A huge manta ray, with a pair of wings over every row of riders. */
const LOOK: HangingLook = {
  style: 'flying',
  frame: '#2f7f9a',
  wheel: '#15344f',
  seat: '#164a72',
  padding: '#5fd0d6',
  bar: '#ffb38f',
};
const [TOP, EDGE, BELLY] = ['#1c5f8f', '#5fc4cf', '#eaf4f4'];
const WINGS: RayWings = {
  front: -0.95,
  back: 1.2,
  y: -0.44,
  span: 1.38,
  tip: [0.72, 0.2],
  thick: 0.26,
  top: TOP,
  edge: EDGE,
  belly: BELLY,
  spots: '#bfe9f0',
};

function car(detail: Detail): Part {
  const part = new Part();
  flyingBeds(part, LOOK, detail);
  rayWings(part, WINGS, detail);
  for (const side of [-1, 1])
    part.add('glow', rounded([0.05, 0.02, 0.34], 0.01, detail), {
      at: [side * 0.98, -0.36, 0.42],
      turn: [0, side * 0.5, side * 0.2],
      colour: '#9ff0ff',
    });
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.join(mantaHead({ top: TOP, belly: BELLY, edge: EDGE }, detail), {
    at: [0, -0.47, -1.62],
    size: 1.12,
  });
  rayWings(
    part,
    { ...WINGS, front: -1.9, back: -0.2, tip: [-0.35, 0.3], span: 1.45, thick: 0.3 },
    detail,
  );
  return part;
}

function tail(detail: Detail): Part {
  const part = new Part();
  const wave = (share: number): [number, number, number] => [
    0.08 * Math.sin(share * 5),
    -0.44 + 0.1 * Math.sin(share * 3),
    1.05 + share * 2.1,
  ];
  part.add('gloss', tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(wave), 0.045, detail), { colour: TOP });
  part.add('gloss', new ConeGeometry(0.13, 0.7, pick(detail, 14, 8, 5)), {
    at: [0, -0.43, 1.32],
    turn: [Math.PI / 2, 0, 0],
    colour: TOP,
  });
  part.add('gloss', new ConeGeometry(0.16, 0.36, 4), {
    at: [0, -0.28, 1.2],
    turn: [0.5, Math.PI / 4, 0],
    size: [0.25, 1, 1],
    colour: EDGE,
  });
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.4,
} satisfies ModelSource;
