import { boat, elephantHead, foredeck, gunwale } from '../kit/boats.ts';
import type { BoatLook, Hull } from '../kit/boats.ts';
import { tube } from '../kit/fairground.ts';
import { LEAF, frond, hibiscus } from '../kit/jungle.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';

/** A long canoe with painted bands, and the head of an elephant for a prow. */
const [WOOD, DARK, RED, GOLD, JADE, CREAM] = [
  '#8a5a34',
  '#5a371f',
  '#b8382c',
  '#d9a63a',
  '#2f8f76',
  '#f1e2c0',
];
const HULL: Hull = {
  half: 0.9,
  bowHeight: 0.8,
  sternHeight: 0.82,
  side: 0.54,
  transom: 0.72,
  taper: 0.4,
  square: 2.4,
};
const LOOK: BoatLook = {
  style: 'water',
  frame: DARK,
  wheel: RED,
  seat: JADE,
  padding: '#e8c779',
  bar: RED,
  holds: 'lap',
  floor: 0.7,
  hull: HULL,
  // A row of painted teeth runs along each side, between two lines.
  outside: (down, back) => {
    if (down < 0.12) return GOLD;
    if (down < 0.42) {
      const tooth = Math.abs(((back * 17) % 1) * 2 - 1);
      return tooth > (down - 0.12) / 0.3 ? RED : CREAM;
    }
    return down < 0.5 ? JADE : WOOD;
  },
  sternBoard: WOOD,
  inside: '#a97545',
  boards: '#c39a63',
  trim: DARK,
  trimMaterial: 'wood',
};

function car(detail: Detail): Part {
  const part = new Part();
  boat(part, LOOK, detail);
  foredeck(part, HULL, -1.42, 0.1, WOOD, detail, 'wood');
  if (detail === 2) return part;
  // Rope is lashed along the top of both sides, with a flower here and there.
  for (const side of [-1, 1]) {
    const line = gunwale(HULL, side, 24, 0.05, -0.02).slice(5);
    for (const at of line) {
      part.add('cloth', blob(detail, 9), { at, size: [0.065, 0.06, 0.03], colour: '#e2cda0' });
    }
    hibiscus(part, [side * 0.82, 0.74, -1.15], [0.3, 0, side * -0.9], 0.12, '#ff5d6c', detail);
    hibiscus(part, [side * 0.76, 0.76, -1.36], [0, 1, side * -0.7], 0.1, '#ffb52e', detail);
  }
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'wood',
    tube(
      [
        [0, 0.3, -1.75],
        [0, 0.5, -2.05],
        [0, 0.72, -2.25],
      ],
      0.2,
      detail,
    ),
    { colour: DARK },
  );
  elephantHead(
    part,
    { hide: '#8d97a3', ear: '#d99a94', tusk: CREAM, gold: GOLD, jewel: '#5affc8' },
    {
      cell: pick(detail, 0.075, 0.14, 0.3),
      placing: { at: [0, 0.78, -2.3], turn: [-0.05, Math.PI, 0], size: 0.56 },
    },
    detail,
  );
  return part;
}

/** Palm leaves stand up at the stern, and keep off a little of the rain. */
function tail(detail: Detail): Part {
  const part = new Part();
  const count = pick(detail, 7, 5, 3);
  for (let index = 0; index < count; index++) {
    const lean = (index / (count - 1)) * 2 - 1;
    frond(
      part,
      {
        at: [lean * 0.42, 0.74, 1.94],
        turn: lean * 1.1,
        length: 0.72,
        width: 0.42,
        rise: 0.75 - Math.abs(lean) * 0.3,
        droop: 0.3,
        colour: index % 2 ? LEAF.light : LEAF.mid,
        fingers: 7,
      },
      detail,
    );
  }
  for (const x of [-0.4, 0, 0.4]) {
    part.add('gold', blob(detail, 12), { at: [x, 0.82, 1.98], size: 0.1, colour: GOLD });
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.5,
} satisfies ModelSource;
