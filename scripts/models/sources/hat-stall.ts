import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, bulb, lathe, rounded } from '../kit/fairground.ts';
import { HATS, topHat } from '../kit/keepsakes.ts';
import { COUNTER, menuBoard } from '../kit/kiosk.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { bend, knob, plinth } from '../kit/stands.ts';

/** A round hut that wears a top hat of its own. */

const [PLUM, LILAC, BAND] = ['#5a3f8f', '#cdbfe6', '#f2b632'];
const [WIDE, TOP] = [1.02, 2.36];
const GAP = 1.05;

/** A hat on a turned wooden stand, with its rim at a height of 0.17 above the stand's top. */
function onStand(
  part: Part,
  kind: number,
  at: [number, number, number],
  turn: number,
  detail: Detail,
) {
  const [x, y, z] = at;
  bar(part, 'wood', [x, y, z], [x, y + 0.2, z], 0.014, PAINT.oak, detail);
  part.add('wood', new CylinderGeometry(0.07, 0.08, 0.02, pick(detail, 16, 8, 5)), {
    at: [x, y + 0.01, z],
    colour: PAINT.oak,
  });
  part.add('wood', new SphereGeometry(0.1, pick(detail, 14, 8, 5), pick(detail, 9, 5, 3)), {
    at: [x, y + 0.27, z],
    size: [1, 1.1, 1],
    colour: '#d9b27a',
  });
  part.join((HATS[kind] as (typeof HATS)[number])(detail), {
    at: [x, y + 0.13, z],
    turn: [0, turn, 0],
  });
}

function hut(part: Part, detail: Detail): void {
  plinth(part, 1.4, '#cfc6d8', detail);
  bend(
    part,
    { material: 'gloss', colour: PLUM, radius: [WIDE, WIDE], from: 0.14, to: COUNTER - 0.02 },
    detail,
  );
  bend(
    part,
    {
      material: 'gloss',
      colour: LILAC,
      radius: [WIDE, WIDE],
      from: COUNTER - 0.02,
      to: TOP,
      gap: GAP,
    },
    detail,
  );
  bend(
    part,
    {
      material: 'wood',
      colour: PAINT.oak,
      radius: [WIDE + 0.32, WIDE + 0.32],
      from: COUNTER - 0.04,
      to: COUNTER + 0.02,
      thick: 0.62,
      only: GAP + 0.08,
    },
    detail,
  );
  for (const y of [0.2, COUNTER - 0.1]) {
    bend(
      part,
      {
        material: 'gold',
        colour: PAINT.gold,
        radius: [WIDE + 0.02, WIDE + 0.02],
        from: y,
        to: y + 0.04,
        thick: 0.03,
      },
      detail,
    );
  }
  if (detail === 2) return;
  // Buttons down the front, like those of a smart coat, with lapels of lilac.
  const panels = 14;
  for (let index = 0; index < panels; index++) {
    const angle = ((index + 0.5) / panels) * Math.PI * 2;
    part.add('gloss', rounded([0.26, 0.56, 0.03], 0.012, detail), {
      at: [Math.sin(angle) * WIDE, 0.6, Math.cos(angle) * WIDE],
      turn: [0, angle, 0],
      colour: LILAC,
    });
    part.add('gold', new SphereGeometry(0.032, pick(detail, 12, 7, 0), pick(detail, 8, 5, 0)), {
      at: [Math.sin(angle) * (WIDE + 0.02), 0.6, Math.cos(angle) * (WIDE + 0.02)],
      colour: PAINT.gold,
    });
  }
  for (const side of [-1, 1]) {
    const angle = side * GAP;
    bar(
      part,
      'gold',
      [Math.sin(angle) * WIDE, COUNTER, Math.cos(angle) * WIDE],
      [Math.sin(angle) * WIDE, TOP, Math.cos(angle) * WIDE],
      0.04,
      PAINT.gold,
      detail,
    );
  }
}

function display(part: Part, detail: Detail): void {
  const front = COUNTER + 0.02;
  onStand(part, 2, [-0.52, front, 0.88], Math.PI, detail);
  if (detail === 2) return;
  onStand(part, 0, [0.02, front, 1.0], Math.PI + 0.3, detail);
  onStand(part, 1, [0.55, front, 0.86], Math.PI, detail);
  // More hats on pegs at the back.
  const simple = pick(detail, 1, 2, 2) as Detail;
  for (let index = 0; index < 5; index++) {
    const angle = Math.PI + (index - 2) * 0.5;
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    const y = 1.72 + (index % 2) * 0.22;
    bar(part, 'wood', [s * 0.94, y, c * 0.94], [s * 0.72, y + 0.03, c * 0.72], 0.014, PAINT.oak, 1);
    part.join((HATS[index % HATS.length] as (typeof HATS)[number])(simple), {
      at: [s * 0.74, y - 0.17, c * 0.74],
      turn: [0, angle, 0],
    });
  }
  // Two more outside, one on each side.
  for (const [side, kind] of [
    [-1, 3],
    [1, 4],
  ] as const) {
    const angle = side * 1.62;
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    bar(part, 'gold', [s * WIDE, 1.62, c * WIDE], [s * 1.26, 1.7, c * 1.26], 0.018, PAINT.brass, 1);
    part.join((HATS[kind] as (typeof HATS)[number])(simple), {
      at: [s * 1.28, 1.52, c * 1.28],
      turn: [0, angle + Math.PI, 0],
      size: 1.15,
    });
  }
  // A mirror, so that people can see how they look.
  part.add('gold', new CylinderGeometry(0.19, 0.19, 0.03, pick(detail, 28, 14, 0)), {
    at: [0.86, 1.72, 0.52],
    turn: [Math.PI / 2, 0, -0.95],
    colour: PAINT.gold,
  });
  part.add('glass', new CylinderGeometry(0.16, 0.16, 0.036, pick(detail, 28, 14, 0)), {
    at: [0.862, 1.72, 0.522],
    turn: [Math.PI / 2, 0, -0.95],
    colour: '#dfeaf0',
  });
  menuBoard(part, [-1.0, 1.72, 0.62], -1.02, detail);
}

function stall(detail: Detail): Part {
  const part = new Part();
  hut(part, detail);
  display(part, detail);
  // The roof is a top hat, tipped to one side as if to say good day.
  const hat = new Part();
  hat.join(topHat(detail, PLUM, BAND), { size: 0.92 });
  hat.add(
    'matte',
    lathe(
      [
        [0, 0.0],
        [0.92, 0.0],
      ].reverse() as [number, number][],
      pick(detail, 32, 16, 9),
    ),
    {
      at: [0, -0.005, 0],
      colour: '#3c2a63',
    },
  );
  part.join(hat, { at: [0, TOP + 0.02, 0], turn: [0.05, 0, -0.06] });
  if (detail < 2) {
    // A feather in the band.
    const feather = pick(detail, 16, 8, 0);
    for (let index = 0; index < feather; index++) {
      const share = index / (feather - 1);
      const y = TOP + 0.3 + share * 1.35;
      const x = 1.02 + Math.sin(share * 2.2) * 0.3;
      for (const side of [-1, 1]) {
        part.add('cloth', new SphereGeometry(0.13 * Math.sin(0.25 + share * 2.6), 6, 4), {
          at: [x + 0.03, y, side * 0.06],
          turn: [side * 0.5, 0, -0.6 - share * 0.4],
          size: [0.35, 1.1, 0.7],
          colour: share > 0.7 ? '#f4f0e6' : '#e8568f',
        });
      }
    }
    for (let index = 0; index < 14; index++) {
      const angle = (index / 14) * Math.PI * 2;
      bulb(part, [Math.sin(angle) * 1.24, TOP - 0.02, Math.cos(angle) * 1.24], 0.036, detail);
    }
  }
  knob(part, [0, TOP + 1.58, 0], 0.06, detail);
  return part;
}

export default {
  build: (detail) => ({ static: stall(detail) }),
  shading: 0.45,
} satisfies ModelSource;
