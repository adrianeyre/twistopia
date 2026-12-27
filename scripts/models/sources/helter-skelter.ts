import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import {
  PAINT,
  archway,
  bar,
  bulb,
  fenceRound,
  finial,
  flag,
  lathe,
  railings,
  ring,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

type Point = [number, number, number];

const TOP = 10;
/** The slide's centre line, which must match the route in the Ride's definition. */
const SLIDE = { turns: -3.25, startRadius: 2.45, endRadius: 4.1, endHeight: 0.55 };
const STAIRS = {
  turns: 3.625,
  startAngle: -Math.PI / 4,
  startRadius: 1.301,
  endRadius: 1.15,
  low: 0.2,
};
const SLOPE = (SLIDE.endRadius - SLIDE.startRadius) / (TOP - SLIDE.endHeight);
/** The tower's outside, just inside the slide at every height. */
const wall = (y: number) => 1.88 + (TOP - y) * SLOPE;

const round = (angle: number, radius: number, y: number): Point => [
  Math.sin(angle) * radius,
  y,
  Math.cos(angle) * radius,
];

const slideAngle = (share: number) => Math.PI + SLIDE.turns * Math.PI * 2 * share;

/** The slide's trough: distance out from its middle, and height above the rider's seat. */
const TROUGH: readonly (readonly [number, number])[] = [
  [-0.5, 0.36],
  [-0.47, 0.1],
  [-0.36, -0.01],
  [0, -0.035],
  [0.36, -0.01],
  [0.47, 0.1],
  [0.52, 0.46],
];

function troughAt(u: number, grow: number): readonly [number, number] {
  const place = u * (TROUGH.length - 1);
  const index = Math.min(TROUGH.length - 2, Math.floor(place));
  const [a, b] = [TROUGH[index], TROUGH[index + 1]] as [
    readonly [number, number],
    readonly [number, number],
  ];
  const share = place - index;
  const out = a[0] + (b[0] - a[0]) * share;
  return [out * (1 + grow * 0.08), a[1] + (b[1] - a[1]) * share - grow * 0.06];
}

function slide(part: Part, detail: Detail): void {
  const along = pick(detail, 260, 120, 52);
  const across = pick(detail, 12, 6, 4);
  const spiral =
    (grow: number) =>
    (u: number, v: number): Point => {
      const [out, up] = troughAt(u, grow);
      const radius = SLIDE.startRadius + (SLIDE.endRadius - SLIDE.startRadius) * v;
      return round(slideAngle(v), radius + out, TOP + (SLIDE.endHeight - TOP) * v + up);
    };
  const runOut =
    (grow: number) =>
    (u: number, v: number): Point => {
      const [out, up] = troughAt(u, grow);
      return [SLIDE.endRadius + out, SLIDE.endHeight - 0.25 * v + up, v * 4.1];
    };
  for (const [shape, length] of [
    [spiral, along],
    [runOut, pick(detail, 12, 6, 2)],
  ] as const) {
    part.add('gloss', sheet(across, length, shape(0), true), { colour: PAINT.yellow });
    part.add('gloss', sheet(across, length, shape(1)), { colour: PAINT.red });
    if (detail === 2) continue;
    for (const edge of [0, 1]) {
      const count = Math.round(length / 2);
      const rim = Array.from({ length: count + 1 }, (_, index) => shape(0)(edge, index / count));
      part.add('gloss', tube(rim, 0.04, detail === 0 ? 1 : 2), {
        colour: edge ? PAINT.blue : PAINT.red,
      });
    }
  }
  if (detail === 2) return;
  // Brackets hold the slide to the tower, with a light on each.
  const brackets = 39;
  for (let index = 1; index < brackets; index++) {
    const share = index / brackets;
    const angle = slideAngle(share);
    const radius = SLIDE.startRadius + (SLIDE.endRadius - SLIDE.startRadius) * share;
    const height = TOP + (SLIDE.endHeight - TOP) * share;
    if (height > 0.9) {
      bar(
        part,
        'metal',
        round(angle, wall(height - 0.55) - 0.02, height - 0.55),
        round(angle, radius + 0.2, height - 0.1),
        0.035,
        PAINT.iron,
        detail,
      );
      bar(
        part,
        'metal',
        round(angle, wall(height - 0.12) - 0.02, height - 0.12),
        round(angle, radius + 0.42, height - 0.12),
        0.03,
        PAINT.iron,
        detail,
      );
    }
    for (const lamp of [0, 0.5]) {
      const along_ = (index + lamp) / brackets;
      const spot = spiral(0)(1, along_);
      bulb(part, [spot[0], spot[1] + 0.09, spot[2]], 0.055, detail);
    }
  }
}

function tower(part: Part, detail: Detail): void {
  const sides = pick(detail, 72, 72, 24);
  const stripe = sides / 12;
  const [low, head] = [0.12, 2.32];
  for (let column = 0; column < sides; column++) {
    const [from, to] = [column, column + 1].map((side) => (side / sides) * Math.PI * 2) as [
      number,
      number,
    ];
    // Leave the doorway open, from 25 degrees to 5 degrees left of the front.
    const isDoor = detail < 2 && column >= 67 && column < 71;
    const colour = Math.floor(column / stripe) % 2 ? PAINT.cream : PAINT.red;
    for (const outer of [true, false]) {
      if (!outer && detail === 2) continue;
      const inset = outer ? 0 : 0.09;
      const start = isDoor ? head : low;
      part.add(
        outer ? 'gloss' : 'matte',
        sheet(
          1,
          pick(detail, 14, 5, 2),
          (u, v) => {
            const y = start + (TOP - start) * v;
            return round(from + (to - from) * u, wall(y) - inset, y);
          },
          !outer,
        ),
        outer ? { colour, vary: 0.09 } : { colour: '#c99e6d', vary: 0.16 },
      );
    }
  }
  const bands = [low + 0.1, 2.45, 4.9, 7.4, TOP - 0.12];
  for (const height of bands) {
    part.add(
      'gloss',
      lathe(
        [
          [wall(height) - 0.02, height + 0.1],
          [wall(height) + 0.05, height + 0.08],
          [wall(height) + 0.05, height - 0.08],
          [wall(height) - 0.02, height - 0.1],
        ].reverse() as [number, number][],
        sides,
      ),
      height < 1 && detail < 2 ? { colour: PAINT.navy, size: [1, 0.4, 1] } : { colour: PAINT.navy },
    );
  }
  if (detail === 2) {
    part.box('matte', [1, 2.1, 0.12], {
      at: [-0.92, 1.2, 3.42],
      turn: [-0.16, -0.26, 0],
      colour: '#2a1c14',
    });
    return;
  }
  // The door frame, facing the entrance.
  const door = (angle: number, y: number) => round((angle * Math.PI) / 180, wall(y) + 0.03, y);
  for (const angle of [-25.4, -4.6])
    bar(part, 'gloss', door(angle, 0.1), door(angle, head), 0.08, PAINT.navy, detail);
  part.add(
    'gloss',
    tube(
      [-25.4, -20, -15, -10, -4.6].map((angle, index) => {
        const lift = [0, 0.05, 0.07, 0.05, 0][index] as number;
        return door(angle, head + lift - 0.02);
      }),
      0.09,
      detail,
    ),
    { colour: PAINT.navy },
  );
  // Small round windows that follow the stairs.
  for (let index = 0; index < 9; index++) {
    const share = (index + 1.1) / 10.4;
    const angle = STAIRS.startAngle + STAIRS.turns * Math.PI * 2 * share + 0.4;
    const y = STAIRS.low + (TOP - STAIRS.low) * share + 1.35;
    if (y > TOP - 0.6) continue;
    const turn: Point = [-Math.atan(SLOPE), angle, 0];
    part.add(
      'gold',
      new TorusGeometry(0.25, 0.05, pick(detail, 10, 6, 4), pick(detail, 28, 14, 8)),
      {
        at: round(angle, wall(y) + 0.02, y),
        turn,
        colour: PAINT.gold,
      },
    );
    part.add('glass', new SphereGeometry(0.25, 20, 10), {
      at: round(angle, wall(y) + 0.01, y),
      turn,
      size: [1, 1, 0.12],
      colour: '#bcd8e2',
    });
  }
}

function stairs(part: Part, detail: Detail): void {
  if (detail === 2) return;
  const count = 54;
  for (let index = 0; index < count; index++) {
    const share = (index + 0.5) / count;
    const angle = STAIRS.startAngle + STAIRS.turns * Math.PI * 2 * share;
    const y = STAIRS.low + ((TOP - STAIRS.low) * (index + 1)) / count;
    const outer = Math.min(1.75, wall(y) - 0.14);
    const width = (STAIRS.turns * Math.PI * 2 * 1.35) / count;
    part.add(
      'wood',
      sheet(
        1,
        1,
        (u, v) => round(angle + (u - 0.5) * (width / 1.35) * 1.25, 0.1 + (outer - 0.1) * v, y),
        true,
      ),
      { colour: PAINT.oak, vary: 0.16 },
    );
    part.add(
      'wood',
      sheet(
        1,
        1,
        (u, v) =>
          round(angle + (u - 0.5) * (width / 1.35) * 1.25, 0.1 + (outer - 0.1) * v, y - 0.06),
        false,
      ),
      { colour: PAINT.darkOak },
    );
    part.add(
      'wood',
      sheet(
        1,
        1,
        (u, v) =>
          round(angle - 0.5 * (width / 1.35) * 1.25, 0.1 + (outer - 0.1) * u, y - 0.18 + v * 0.18),
        true,
      ),
      {
        colour: PAINT.darkOak,
      },
    );
  }
  bar(part, 'wood', [0, 0.1, 0], [0, TOP + 0.9, 0], 0.12, PAINT.cream, detail);
  // A handrail on the outside of the climb.
  const rail = Array.from({ length: 60 }, (_, index) => {
    const share = index / 59;
    const y = STAIRS.low + (TOP - STAIRS.low) * share + 0.95;
    return round(
      STAIRS.startAngle + STAIRS.turns * Math.PI * 2 * share,
      Math.min(1.72, wall(Math.min(y, TOP)) - 0.16),
      y,
    );
  });
  part.add('gold', tube(rail.slice(4, 56), 0.026, detail === 0 ? 1 : 2), { colour: PAINT.brass });
}

function cabin(part: Part, detail: Detail): void {
  const sides = pick(detail, 48, 24, 12);
  // The floor stops short of the stairwell.
  part.add(
    'wood',
    lathe(
      [
        [1.62, TOP - 0.05],
        [2.05, TOP - 0.05],
        [2.05, TOP],
        [1.62, TOP],
      ].reverse() as [number, number][],
      sides,
    ),
    { colour: PAINT.pine },
  );
  const posts = 8;
  for (let index = 0; index < posts; index++) {
    const angle = ((index + 0.5) / posts) * Math.PI * 2;
    const at = round(angle, 1.92, 0);
    bar(part, 'gloss', [at[0], TOP, at[2]], [at[0], 12.62, at[2]], 0.075, PAINT.cream, detail);
    if (detail < 2) finial(part, [at[0], TOP + 1.02, at[2]], 0.1, detail);
    // Low walls between the posts, apart from where riders step out on to the slide.
    if (index === 3) continue;
    const [from, to] = [angle, angle + (Math.PI * 2) / posts];
    for (const back of [false, true]) {
      part.add(
        'gloss',
        sheet(
          pick(detail, 8, 4, 1),
          1,
          (u, v) => round(from + (to - from) * u, 1.92 + (back ? -0.03 : 0.03), TOP + v * 0.95),
          back,
        ),
        {
          colour: index % 2 ? PAINT.red : PAINT.blue,
        },
      );
    }
    const top = Array.from({ length: 7 }, (_, step) =>
      round(from + ((to - from) * step) / 6, 1.92, TOP + 0.97),
    );
    part.add('gold', tube(top, 0.05, detail), { colour: PAINT.gold });
    if (detail < 2) {
      const middle = (from + to) / 2;
      part.add('gold', new TorusGeometry(0.24, 0.035, 8, pick(detail, 26, 14, 8)), {
        at: round(middle, 1.94, TOP + 0.5),
        turn: [0, middle, 0],
        colour: PAINT.gold,
      });
    }
  }
  // An onion-shaped roof in stripes, with a scalloped edge.
  const profile = [
    [2.55, 12.45],
    [2.35, 12.72],
    [1.75, 13.05],
    [1.25, 13.55],
    [1.0, 14.1],
    [0.85, 14.5],
    [0.55, 15.0],
    [0.22, 15.5],
    [0.08, 15.95],
  ] as const;
  const panels = 16;
  const across = pick(detail, 4, 2, 1);
  for (let index = 0; index < panels; index++) {
    part.add(
      'gloss',
      sheet(across, profile.length - 1, (u, v) => {
        const [radius, y] = profile[Math.round(v * (profile.length - 1))] as readonly [
          number,
          number,
        ];
        const puff = 1 + (detail === 2 ? 0 : Math.sin(u * Math.PI) * 0.035);
        return round(((index + u) / panels) * Math.PI * 2, radius * puff, y);
      }),
      { colour: index % 2 ? PAINT.cream : PAINT.red },
    );
    if (detail === 2) continue;
    const angle = ((index + 0.5) / panels) * Math.PI * 2;
    part.add('gloss', new CylinderGeometry(0.46, 0.46, 0.05, 18, 1, false, -Math.PI / 2, Math.PI), {
      at: round(angle, 2.5, 12.47),
      turn: [Math.PI / 2, 0, -angle],
      size: [1, 1, 0.75],
      colour: index % 2 ? PAINT.red : PAINT.cream,
    });
    bulb(part, round((index / panels) * Math.PI * 2, 2.58, 12.48), 0.07, detail);
  }
  part.add(
    'wood',
    lathe(
      [
        [0, 12.62],
        [2.5, 12.46],
      ].reverse() as [number, number][],
      sides,
    ),
    { colour: PAINT.pine },
  );
  part.add(
    'wood',
    lathe(
      [
        [2.5, 12.45],
        [0, 12.6],
      ].reverse() as [number, number][],
      sides,
    ),
    { colour: PAINT.pine },
  );
  part.add('gold', ring(2.5, 0.05, detail), {
    at: [0, 12.5, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  finial(part, [0, 15.75, 0], 0.32, detail);
  flag(part, [0, 16.1, 0], 0.95, PAINT.blue, detail);
}

function base(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 72, 36, 16);
  part.add(
    'wood',
    lathe(
      [
        [0, 0.12],
        [4.95, 0.12],
        [5.0, 0.08],
        [5.0, 0],
      ].reverse() as [number, number][],
      sides,
    ),
    { colour: PAINT.pine },
  );
  // Rings of boards.
  if (detail === 0) {
    for (let index = 0; index < 8; index++) {
      part.add('matte', ring(1.2 + index * 0.52, 0.008, detail), {
        at: [0, 0.12, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.darkOak,
      });
    }
  }
  tower(part, detail);
  stairs(part, detail);
  slide(part, detail);
  cabin(part, detail);
  // The landing mat, and a rack of spare mats beside the way in.
  part.add('cloth', rounded([1.5, 0.1, 1.5], 0.04, detail), {
    at: [4.05, 0.08, 4.75],
    colour: PAINT.blue,
  });
  for (let index = 0; index < 6; index++) {
    part.add('cloth', rounded([0.6, 0.045, 0.85], 0.02, detail), {
      at: [-3.6, 0.16 + index * 0.05, 4.1],
      turn: [0, 0.5 + (index % 3) * 0.05, 0],
      colour: ['#a5784a', '#b98d5a', '#8f6539'][index % 3] as string,
    });
  }
  fenceRound(part, 5.75, 5.75, [-1.5, 1.5], detail);
  archway(part, [-1.5, 0, 5.75], true, detail);
  archway(part, [1.5, 0, 5.75], false, detail);
  railings(
    part,
    [
      [
        [0, 0.05, 5.6],
        [0, 0.05, 4.3],
      ],
    ],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: base(detail) }),
  shading: 0.55,
} satisfies ModelSource;
