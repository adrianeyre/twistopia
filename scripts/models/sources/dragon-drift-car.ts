import { ConeGeometry, SphereGeometry } from 'three';
import { fins, flyingBeds, talon } from '../kit/hanging.ts';
import type { HangingLook } from '../kit/hanging.ts';
import type { Point } from '../kit/coaster.ts';
import { bar } from '../kit/fairground.ts';
import { paperLantern } from '../kit/orient.ts';
import { Part, between, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { scaly, serpentHead } from '../kit/serpents.ts';
import type { SerpentLook } from '../kit/serpents.ts';

/** A long eastern dragon in red and gold, who chases a shining pearl. */
const LOOK: HangingLook = {
  style: 'flying',
  frame: '#1f7a5c',
  wheel: '#3a2420',
  seat: '#8c1f26',
  padding: '#f1c14b',
  bar: '#2f9a78',
};
const HIDE = { back: '#b3202a', side: '#d9452f', belly: '#f1cf6a' };
const HEAD: SerpentLook = {
  ...HIDE,
  eye: '#fff07a',
  horns: 'antlers',
  horn: '#e8b84a',
  whiskers: '#f1c14b',
  mane: ['#2f9a78', '#1f7a5c', '#57bd8f'],
  roar: 0.8,
};

function car(detail: Detail): Part {
  const part = new Part();
  flyingBeds(part, LOOK, detail);
  scaly(
    part,
    {
      path: [
        [0, -0.45, -1.32],
        [0.07, -0.43, -0.6],
        [-0.07, -0.43, 0.6],
        [0, -0.45, 1.32],
      ],
      radius: () => 0.2,
      hide: HIDE,
    },
    detail,
  );
  // Fins like flames, green at the root and gold at the tips.
  fins(
    part,
    'cloth',
    [
      [0, -0.5],
      [0.5, -0.36],
      [1.18, 0.05],
      [0.7, 0],
      [1.02, 0.52],
      [0.55, 0.34],
      [0.72, 0.92],
      [0.28, 0.5],
      [0, 0.6],
    ],
    { at: [0.16, -0.36, 0], lean: 0.1, thick: 0.014 },
    (x) => (Math.abs(x) > 0.62 ? '#f1c14b' : '#2f9a78'),
    detail,
  );
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  scaly(
    part,
    {
      path: [
        [0, -0.45, -1.2],
        [0, -0.43, -1.6],
        [0, -0.46, -2],
      ],
      radius: (along) => 0.2 + along * 0.05,
      hide: HIDE,
    },
    detail,
  );
  part.join(serpentHead(HEAD, detail), { at: [0, -0.5, -2.32], size: 1.25, turn: [0.04, 0, 0] });
  for (const side of [-1, 1]) {
    const elbow: Point = [side * 0.62, -0.5, -1.55];
    const hand: Point = [side * 0.72, -0.62, -2.05];
    scaly(
      part,
      {
        path: [[side * 0.12, -0.45, -1.35], elbow, hand],
        radius: (along) => 0.12 - along * 0.04,
        hide: HIDE,
      },
      detail === 0 ? 1 : detail,
    );
    part.join(talon('#f1cf6a', '#2b2622', detail), {
      at: [hand[0], hand[1] + 0.12, hand[2] + 0.05],
      turn: [0.9, 0, 0],
      size: 1.05,
    });
    const { length, ...place } = between(elbow, [side * 0.8, -0.42, -1.15]);
    part.add('cloth', new ConeGeometry(0.1, length, 5), { ...place, colour: '#f1c14b' });
  }
  // The pearl is always just out of reach.
  part.add('glow', new SphereGeometry(0.15, pick(detail, 22, 12, 7), pick(detail, 16, 9, 5)), {
    at: [0, -0.62, -3.5],
    colour: '#fff6dc',
  });
  for (const side of [-1, 1])
    bar(
      part,
      'gold',
      [side * 0.1, -0.9, -2.75],
      [side * 0.06, -0.72, -3.42],
      0.016,
      '#e8b84a',
      detail,
    );
  return part;
}

function tail(detail: Detail): Part {
  const part = new Part();
  const path: readonly Point[] = [
    [0, -0.45, 1.25],
    [0.1, -0.5, 1.7],
    [-0.12, -0.44, 2.2],
    [0.08, -0.32, 2.75],
  ];
  scaly(
    part,
    {
      path,
      radius: (along) => 0.19 * (1 - along * 0.8),
      hide: HIDE,
      spines: { high: (along) => (along > 0.3 ? 0.16 : 0), colour: '#2f9a78' },
    },
    detail,
  );
  for (let flame = 0; flame < 5; flame++) {
    const swing = (flame - 2) * 0.32;
    const long = 0.75 - Math.abs(flame - 2) * 0.1;
    const { length, ...place } = between(
      [0.08, -0.32, 2.7],
      [0.08 + Math.sin(swing) * long, -0.3 + (flame % 2) * 0.06, 2.7 + Math.cos(swing) * long],
    );
    part.add('cloth', new ConeGeometry(0.09, length, pick(detail, 7, 5, 3)), {
      ...place,
      size: [1, 1, 0.4],
      colour: flame % 2 ? '#f1c14b' : '#2f9a78',
    });
  }
  paperLantern(part, [0, -0.55, 1.75], 0.62, '#ff7a3a', detail);
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.4,
} satisfies ModelSource;
