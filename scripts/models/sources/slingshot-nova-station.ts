import { CylinderGeometry } from 'three';
import { cutout } from '../kit/buildings.ts';
import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  platform,
  roof,
  star,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { ENDS, backWall, drum, eaveGlow, globe, hoop } from '../kit/coasters.ts';
import { bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [VIOLET, NIGHT, GOLD, CREAM, LILAC] = ['#5b3fc4', '#2a2068', '#f2b93b', '#fff1c4', '#8f7cf0'];
/** The dome of an observatory, drawn out along the platform. */
const LINE: readonly Flat[] = Array.from({ length: 11 }, (_, index): Flat => {
  const angle = Math.PI * (1 - index / 10);
  return [
    MIDDLE + Math.cos(angle) * (RIGHT - LEFT + 0.7) * 0.5,
    EAVES + 0.05 + Math.sin(angle) ** 0.85 * 1.25,
  ];
});

/** A brass telescope on three legs. It looks up at the stars over the track. */
function telescope(part: Part, [x, y, z]: Point, turn: number, detail: Detail): void {
  const whole = new Part();
  for (let leg = 0; leg < 3; leg++) {
    const angle = (leg / 3) * Math.PI * 2;
    bar(
      whole,
      'wood',
      [0, 0.95, 0],
      [Math.cos(angle) * 0.36, 0, Math.sin(angle) * 0.36],
      0.03,
      '#6b3f28',
      detail,
    );
  }
  const pipe = new Part();
  for (const [from, to, radius] of [
    [-0.55, -0.1, 0.06],
    [-0.1, 0.35, 0.085],
    [0.35, 0.85, 0.115],
  ] as const) {
    pipe.add(
      'gold',
      new CylinderGeometry(radius, radius * 0.94, to - from, pick(detail, 18, 10, 6)),
      {
        at: [0, (from + to) / 2, 0],
        colour: '#d9a441',
      },
    );
    pipe.add('gold', hoop(radius, 0.016, detail, 20), {
      at: [0, to, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: GOLD,
    });
  }
  whole.join(pipe, { at: [0, 1.0, 0], turn: [0.85, 0, 0] });
  part.join(whole, { at: [x, y, z], turn: [0, turn, 0] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#6a62a0',
      floor: 'slabs',
      deck: '#b7aeea',
      skirt: NIGHT,
      skirtMaterial: 'gloss',
      line: GOLD,
      step: '#9a8fdc',
      desk: VIOLET,
    },
    detail,
  );
  backWall(part, { material: 'gloss', colours: [NIGHT, '#332879'], boards: 24, cap: GOLD }, detail);
  for (const z of bays(6)) {
    for (const x of POST_X) {
      part.add(
        'gloss',
        lathe(
          [
            [0, 0],
            [0.22, 0],
            [0.2, 0.2],
            [0.1, 0.42],
            [0.09, 3.2],
            [0.2, 3.62],
            [0.22, EAVES + 0.1],
            [0, EAVES + 0.1],
          ],
          pick(detail, 16, 9, 5),
        ),
        { at: [x, 0.06, z], colour: VIOLET },
      );
      if (detail === 2) continue;
      for (const y of [0.52, 3.2]) {
        part.add('gold', hoop(0.11, 0.03, detail, 18), {
          at: [x, y, z],
          turn: [Math.PI / 2, 0, 0],
          colour: GOLD,
        });
      }
    }
    part.add(
      'gloss',
      tube(
        LINE.filter((_, index) => index % 2 === 0).map(([x, y]): Point => [x, y - 0.08, z]),
        0.07,
        detail,
      ),
      { colour: LILAC },
    );
  }
  roof(
    part,
    {
      line: LINE,
      material: 'gloss',
      colour: NIGHT,
      stripes: [NIGHT, NIGHT, VIOLET],
      tile: 1.0,
      rows: 0.1,
    },
    detail,
  );
  eaveGlow(part, LINE, '#ffd36b', detail);
  // Constellations on the outside of the roof.
  const spots = pick(detail, 54, 26, 0);
  for (let index = 0; index < spots; index++) {
    const angle = 0.35 + ((index * 0.5698) % 1) * (Math.PI - 0.7);
    const [x, y] = [
      MIDDLE + Math.cos(angle) * (RIGHT - LEFT + 0.7) * 0.5,
      EAVES + 0.08 + Math.sin(angle) ** 0.85 * 1.25,
    ];
    const size = 0.1 + (index % 4) * 0.04;
    const slope = Math.atan2(Math.cos(angle) * 1.25, Math.sin(angle) * 3.2);
    const shape = new Part();
    shape.add(index % 3 ? 'gold' : 'glow', cutout(star(5, size, size * 0.42), 0.04, detail), {
      turn: [-Math.PI / 2, 0, 0],
      colour: index % 3 ? GOLD : CREAM,
    });
    part.join(shape, {
      at: [x, y + 0.01, -0.5 - ((index * 0.7549) % 1) * (LENGTH - 1)],
      turn: [0, 0, -slope],
    });
  }
  for (const [z, facing] of ENDS) {
    const out = z + facing * 0.12;
    part.add(
      'gold',
      tube(
        LINE.map(([x, y]): Point => [x, y + 0.02, out]),
        0.09,
        detail,
      ),
      { colour: GOLD },
    );
    // A star bursts over each end. Its long rays have a light at every tip.
    const burst = new Part();
    const rays = pick(detail, 15, 15, 7);
    for (let ray = 0; ray < rays; ray++) {
      const angle = -0.12 + (ray / (rays - 1)) * (Math.PI + 0.24);
      const long = ray % 2 ? 1.05 : 1.7;
      const tip: Point = [Math.cos(angle) * long, Math.sin(angle) * long * 0.92, 0];
      bar(
        burst,
        'gold',
        [Math.cos(angle) * 0.4, Math.sin(angle) * 0.4, 0],
        tip,
        0.035,
        GOLD,
        detail,
      );
      burst.add('bulb', globe(detail, 10), {
        at: tip,
        size: ray % 2 ? 0.07 : 0.1,
        colour: '#ffe28a',
      });
    }
    burst.add('gold', cutout(star(10, 0.72, 0.42), 0.1, detail), {
      at: [0, 0.05, -0.05],
      colour: GOLD,
    });
    burst.add('glow', cutout(star(10, 0.5, 0.28), 0.1, detail), {
      at: [0, 0.05, 0],
      colour: CREAM,
    });
    part.join(burst, { at: [MIDDLE, EAVES + 1.34, out], turn: [0, facing > 0 ? 0 : Math.PI, 0] });
  }
  if (detail === 2) return part;
  // Little moons light the platform.
  for (let index = 0; index < 6; index++) {
    const z = -1.5 - index * 3;
    bar(part, 'gold', [2.5, EAVES + 1.1, z], [2.5, EAVES + 0.02, z], 0.018, GOLD, detail);
    part.add('bulb', globe(detail, 16), {
      at: [2.5, EAVES - 0.18, z],
      size: 0.2,
      colour: '#ffeab0',
    });
    part.add('gold', hoop(0.31, 0.022, detail, 26), {
      at: [2.5, EAVES - 0.18, z],
      turn: [1.2, 0.3, 0],
      colour: GOLD,
    });
  }
  telescope(part, [3.82, TOP, -1.2], 1.4, detail);
  telescope(part, [3.82, TOP, -16.7], 1.8, detail);
  // Planets on brass stands, between the doors.
  for (const [z, size, colour, ring] of [
    [-7.2, 0.3, '#ff8a3a', true],
    [-10.9, 0.26, '#45b6e6', false],
  ] as const) {
    part.add('gold', new CylinderGeometry(0.05, 0.22, 0.7, 16), {
      at: [3.9, TOP + 0.35, z],
      colour: '#d9a441',
    });
    part.add('gloss', globe(detail, 24), {
      at: [3.9, TOP + 0.95, z],
      size,
      colour: (_x, y) => (Math.sin(y * 34) > 0.3 ? CREAM : colour),
    });
    if (ring) {
      part.add('gold', hoop(size * 1.55, 0.03, detail, 30), {
        at: [3.9, TOP + 0.95, z],
        turn: [1.25, 0.2, 0],
        colour: GOLD,
      });
    }
  }
  // A chart of the phases of the moon runs behind the train.
  for (let phase = 0; phase < 9; phase++) {
    const z = -1.4 - phase * 1.9;
    const face = new Part();
    drum(face, 'gold', [0, 0, 0], 0.32, 0.06, GOLD, detail);
    drum(face, 'glow', [0, 0, 0.03], 0.27, 0.04, CREAM, detail);
    const shift = (phase - 4) * 0.125;
    if (phase !== 4) drum(face, 'gloss', [shift, 0, 0.05], 0.25, 0.04, NIGHT, detail);
    part.join(face, { at: [LEFT + 0.07, 0.68, z], turn: [0, Math.PI / 2, 0] });
  }
  part.add('gold', rounded([0.04, 0.04, LENGTH - 0.6], 0.015, detail), {
    at: [LEFT + 0.05, 0.3, -LENGTH / 2],
    colour: GOLD,
  });
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
