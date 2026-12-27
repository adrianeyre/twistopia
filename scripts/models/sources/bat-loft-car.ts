import { SphereGeometry, TorusGeometry } from 'three';
import { hangingChairs } from '../kit/hanging.ts';
import type { HangingLook } from '../kit/hanging.ts';
import { rounded } from '../kit/fairground.ts';
import { batHead, batWings } from '../kit/moonlight.ts';
import type { BatLook } from '../kit/moonlight.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A family of small brown bats, one after another, that carry their riders between them. */
const LOOK: HangingLook = {
  style: 'inverted',
  frame: '#8a5a3c',
  wheel: '#4a2f3f',
  seat: '#c9694a',
  padding: '#f3d58f',
  bar: '#f0c25a',
};
const BAT: BatLook = {
  fur: '#7a4f3a',
  face: '#d9a679',
  ear: '#f0a3a0',
  wing: '#8f4f7c',
  pose: 'flying',
};

function furry(part: Part, z: number, detail: Detail): void {
  part.add('matte', new SphereGeometry(0.2, pick(detail, 18, 10, 6), pick(detail, 14, 8, 5)), {
    at: [0, -0.4, z],
    size: [0.9, 0.75, 2.3],
    colour: (_x, y) => (y < -0.45 ? BAT.face : BAT.fur),
  });
}

function car(detail: Detail): Part {
  const part = new Part();
  hangingChairs(part, LOOK, detail);
  furry(part, 0.1, detail);
  batWings(
    part,
    { at: [0.12, -0.36, 0.1], span: 1.14, deep: 0.6, lean: 0.1, colour: BAT.wing, bone: '#6a3a5c' },
    detail,
  );
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.join(batHead(BAT, detail), { at: [0, -0.46, -1.3], size: 1.55 });
  furry(part, -0.75, detail);
  // A knitted scarf, because it can be cold up here.
  part.add(
    'gloss',
    new TorusGeometry(0.2, 0.075, pick(detail, 10, 6, 4), pick(detail, 26, 14, 8)),
    {
      at: [0, -0.43, -0.98],
      colour: '#f0c25a',
    },
  );
  part.add('gloss', rounded([0.13, 0.32, 0.05], 0.025, detail), {
    at: [0.14, -0.74, -0.96],
    turn: [0.25, 0, 0.12],
    colour: '#e0893c',
  });
  return part;
}

function tail(detail: Detail): Part {
  const part = new Part();
  // The smallest of the family tries hard to keep up.
  part.join(batHead(BAT, detail), { at: [0, -0.4, 1.3], size: 0.95, turn: [0, Math.PI, 0] });
  furry(part, 0.95, detail);
  batWings(
    part,
    {
      at: [0.08, -0.36, 0.95],
      span: 0.8,
      deep: 0.42,
      lean: 0.2,
      colour: '#b06a94',
      bone: '#6a3a5c',
    },
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.4,
} satisfies ModelSource;
