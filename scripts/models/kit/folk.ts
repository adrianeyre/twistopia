import { SphereGeometry } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { Brush, HALF, TAU, circle, upTo } from './brush.ts';
import type { Flat, Point } from './brush.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';

/** Little painted people with big heads: gnomes, kings, toy soldiers and dolls. */

export interface Look {
  readonly skin: string;
  readonly coat: string;
  readonly trim: string;
  readonly legs?: string;
  readonly boots?: string;
  readonly hair?: string;
  readonly hat?: 'crown' | 'cap' | 'busby' | 'point' | 'helm' | 'hard' | 'pharaoh';
  readonly hatColour?: string;
  readonly beard?: string;
  readonly skirt?: boolean;
  /** What the coat is made of. */
  readonly cloth?: MaterialName;
  /** Closed eyes, for somebody asleep. */
  readonly isAsleep?: boolean;
}

/** An arm that hangs from the origin to a hand. */
export function arm(brush: Brush, hand: Point, from: Point, look: Look, bend = 0.04): void {
  const side = Math.sign(from[0]) || 1;
  const elbow: Point = [
    (from[0] + hand[0]) / 2 + side * bend,
    (from[1] + hand[1]) / 2 - bend,
    (from[2] + hand[2]) / 2,
  ];
  brush.twig(look.cloth ?? 'cloth', [from, elbow, hand], 0.042, look.coat);
  brush.bead('cloth', [from[0], from[1], from[2]], 0.05, look.coat);
  brush.bead('cloth', hand, 0.048, look.trim);
  brush.bead('matte', [hand[0] * 1.02, hand[1] - 0.035, hand[2] + 0.02], 0.042, look.skin);
}

function hatOf(brush: Brush, { hat, hatColour = '#c9382e', trim }: Look): void {
  const top = 0.9;
  if (hat === 'crown') {
    brush.can('gold', [0, top + 0.03, 0], [0.13, 0.115, 0.07], '#e6b53c');
    for (const at of circle(6, 0.122, top + 0.1)) {
      brush.cone('gold', at, [0.03, 0.08], '#e6b53c');
      brush.bead('gloss', [at[0], at[1] + 0.045, at[2]], 0.018, hatColour);
    }
    brush.dome('cloth', [0, top + 0.05, 0], [0.105, 0.08, 0.105], hatColour);
  } else if (hat === 'cap') {
    brush.dome('cloth', [0, top - 0.02, -0.01], [0.165, 0.11, 0.165], hatColour);
    brush.can('cloth', [0, top - 0.015, 0.1], [0.12, 0.13, 0.02], hatColour);
  } else if (hat === 'busby') {
    brush.turned(
      'cloth',
      [0, top - 0.06, 0],
      [
        [0.15, 0],
        [0.175, 0.08],
        [0.17, 0.22],
        [0.11, 0.3],
        [0, 0.32],
      ],
      hatColour,
    );
    brush.box('gold', [0, top + 0.03, 0.165], [0.08, 0.08, 0.02], '#e6b53c');
  } else if (hat === 'point') {
    brush.turned(
      'cloth',
      [0, top - 0.06, -0.01],
      [
        [0.185, 0],
        [0.17, 0.04],
        [0.1, 0.22],
        [0.035, 0.42],
        [0, 0.5],
      ],
      hatColour,
      [-0.12, 0, 0.06],
    );
  } else if (hat === 'helm') {
    brush.dome('metal', [0, top - 0.09, 0], [0.18, 0.19, 0.18], '#aeb6c2');
    brush.can('metal', [0, top - 0.09, 0], [0.19, 0.19, 0.03], '#8d95a3');
    brush.box('metal', [0, top - 0.14, 0.172], [0.03, 0.14, 0.02], '#8d95a3');
    brush.cone('cloth', [0, top + 0.19, -0.03], [0.05, 0.2], hatColour, [-0.4, 0, 0]);
  } else if (hat === 'hard') {
    brush.dome('gloss', [0, top - 0.05, 0], [0.175, 0.15, 0.185], hatColour);
    brush.can('gloss', [0, top - 0.045, 0.03], [0.2, 0.2, 0.02], hatColour);
  } else if (hat === 'pharaoh') {
    // A striped cloth that falls on both shoulders, with a snake over the brow.
    brush.dome('gloss', [0, top - 0.09, -0.02], [0.185, 0.17, 0.185], '#e6b53c');
    for (const side of [-1, 1]) {
      for (const band of upTo(5)) {
        const wide = 0.09 + band * 0.012;
        brush.box(
          'gloss',
          [side * (0.17 + band * 0.012), top - 0.12 - band * 0.055, 0.02],
          [wide, 0.05, 0.13],
          band % 2 ? '#e6b53c' : trim,
        );
      }
    }
    brush.twig(
      'gold',
      [
        [0, top - 0.02, 0.16],
        [0, top + 0.06, 0.2],
        [0, top + 0.1, 0.23],
      ],
      0.018,
      '#e6b53c',
    );
  }
}

/** A figure one unit tall without its hat, that stands on the origin and faces +Z. */
export function doll(
  brush: Brush,
  look: Look,
  /** Where the two hands are, right one first. Left out, the arms are left out too. */
  hands: readonly (Point | null)[] = [],
): void {
  const { skin, coat, trim, legs = coat, boots = '#3a2a1f', hair, beard, skirt = false } = look;
  const cloth = look.cloth ?? 'cloth';
  const torso: Flat[] = skirt
    ? [
        [0.24, 0.02],
        [0.235, 0.06],
        [0.13, 0.36],
        [0.135, 0.46],
        [0.12, 0.54],
        [0.05, 0.585],
        [0, 0.59],
      ]
    : [
        [0, 0.22],
        [0.13, 0.23],
        [0.165, 0.3],
        [0.15, 0.4],
        [0.135, 0.5],
        [0.05, 0.585],
        [0, 0.59],
      ];
  brush.turned(
    cloth,
    [0, 0, 0],
    torso,
    (_x, y) => (skirt && y < 0.07 ? trim : coat),
    undefined,
    [1, 1, 0.82],
  );
  if (!skirt) {
    for (const side of [-1, 1]) {
      brush.can(cloth, [side * 0.075, 0.16, 0], [0.065, 0.055, 0.2], legs);
      brush.ball('gloss', [side * 0.08, 0.045, 0.03], [0.065, 0.05, 0.1], boots);
    }
    brush.can('gloss', [0, 0.31, 0], [0.168, 0.17, 0.035], '#2f2219');
    brush.box('gold', [0, 0.31, 0.142], [0.05, 0.04, 0.02], '#e6b53c');
  }
  brush.can('cloth', [0, 0.57, 0], [0.085, 0.1, 0.035], trim);
  for (const y of [0.42, 0.48]) brush.bead('gold', [0, y, 0.12], 0.016, '#e6b53c');
  hands.forEach((hand, index) => {
    if (hand) arm(brush, hand, [index === 0 ? -0.15 : 0.15, 0.51, 0], look);
  });
  brush.ball('matte', [0, 0.74, 0], [0.165, 0.17, 0.155], skin);
  brush.bead('matte', [0, 0.725, 0.16], 0.035, skin);
  for (const side of [-1, 1]) {
    brush.bead('matte', [side * 0.165, 0.73, 0], 0.035, skin);
    if (look.isAsleep) {
      brush.box('gloss', [side * 0.062, 0.765, 0.142], [0.05, 0.01, 0.012], '#2a1a14');
    } else {
      brush.ball('gloss', [side * 0.062, 0.77, 0.137], [0.02, 0.027, 0.014], '#1c1512');
    }
    brush.ball('matte', [side * 0.09, 0.705, 0.122], [0.026, 0.02, 0.012], '#e58a78');
  }
  brush.twig(
    'gloss',
    [
      [-0.045, 0.672, 0.137],
      [0, 0.655, 0.147],
      [0.045, 0.672, 0.137],
    ],
    0.008,
    '#8a2f2a',
  );
  if (hair) {
    brush.ball('matte', [0, 0.775, -0.035], [0.175, 0.165, 0.15], hair);
    if (skirt) brush.ball('matte', [0, 0.63, -0.1], [0.14, 0.16, 0.07], hair);
  }
  if (beard) {
    brush.ball('matte', [0, 0.6, 0.1], [0.12, 0.14, 0.07], beard);
    for (const side of [-1, 1]) {
      brush.ball('matte', [side * 0.045, 0.692, 0.152], [0.05, 0.02, 0.025], beard, [
        0,
        0,
        side * -0.3,
      ]);
    }
  }
  hatOf(brush, look);
}

/** Adds a figure of any height to a scene. */
export function standing(
  brush: Brush,
  at: Point,
  yaw: number,
  high: number,
  look: Look,
  hands: readonly (Point | null)[] = [
    [-0.24, 0.3, 0.04],
    [0.24, 0.3, 0.04],
  ],
): void {
  const own = brush.fresh();
  doll(own, look, hands);
  brush.put(own, at, yaw, high);
}

/** A figure as a part of its own, for an actor. */
export const figure = (
  detail: Detail,
  high: number,
  look: Look,
  hands: readonly (Point | null)[] = [],
  extra?: (brush: Brush) => void,
): Part => {
  const own = new Brush(detail);
  doll(own, look, hands);
  extra?.(own);
  return new Part().join(own.part, { size: high });
};

/** An open flower with six round petals. */
export function posy(
  brush: Brush,
  [x, y, z]: Point,
  size: number,
  petals: string,
  heart: string,
  turn: Point = [-HALF * 0.6, 0, 0],
): void {
  const own = brush.fresh();
  for (const index of upTo(pick(brush.detail, 6, 5, 0))) {
    const angle = (index / 6) * TAU;
    own.part.add('matte', new SphereGeometry(1, pick(brush.detail, 7, 5, 4), 4), {
      at: [Math.sin(angle) * 0.62, Math.cos(angle) * 0.62, 0],
      size: [0.42, 0.42, 0.16],
      colour: petals,
    });
  }
  own.bead('matte', [0, 0, 0.08], 0.32, heart);
  brush.part.join(own.part, { at: [x, y, z], turn, size });
}
