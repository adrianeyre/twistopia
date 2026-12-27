import { CylinderGeometry, SphereGeometry } from 'three';
import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  block,
  platform,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, beam, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

const [IRON, GREEN, RUST, YELLOW, ORE] = ['#3b4247', '#2f5a48', '#9a5a38', '#e3a92c', '#5d5148'];
const BAYS = 6;
const BAY = LENGTH / BAYS;

/** A toothed wheel, seen from its side. */
function gear(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  teeth: number,
  turn: number,
  colour: string,
  detail: Detail,
): void {
  const edge: Flat[] = Array.from({ length: teeth * 4 }, (_, index) => {
    const angle = (index / (teeth * 4)) * Math.PI * 2 + turn;
    const out = index % 4 < 2 ? radius : radius * 0.84;
    return [Math.cos(angle) * out, Math.sin(angle) * out];
  });
  const wheel = new Part();
  wheel.add('metal', cutout(polygon(edge), 0.09, detail), { colour });
  wheel.add(
    'metal',
    lathe(
      [
        [0, 0],
        [radius * 0.24, 0],
        [radius * 0.22, 0.08],
        [0, 0.09],
      ],
      pick(detail, 20, 10, 6),
    ),
    { at: [0, 0, 0.09], turn: [Math.PI / 2, 0, 0], colour: YELLOW },
  );
  if (detail < 2) {
    for (let spoke = 0; spoke < 6; spoke++) {
      const angle = (spoke / 6) * Math.PI * 2 + turn;
      wheel.add('metal', new CylinderGeometry(radius * 0.12, radius * 0.12, 0.02, 14), {
        at: [Math.cos(angle) * radius * 0.52, Math.sin(angle) * radius * 0.52, 0.095],
        turn: [Math.PI / 2, 0, 0],
        colour: IRON,
      });
    }
  }
  part.join(wheel, { at: [x, y, z] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#7f7468',
      floor: 'boards',
      deck: '#8b6b4c',
      skirt: GREEN,
      skirtMaterial: 'gloss',
      line: YELLOW,
      step: '#7a5c40',
      desk: YELLOW,
    },
    detail,
  );
  for (const z of bays(BAYS)) {
    for (const x of POST_X) {
      // Iron posts of an H shape, held by rivets.
      beam(part, [x, 0.1, z - 0.09], [x, EAVES, z - 0.09], 0.04, GREEN);
      beam(part, [x, 0.1, z + 0.09], [x, EAVES, z + 0.09], 0.04, GREEN);
      part.box('gloss', [0.2, EAVES, 0.04], { at: [x, EAVES / 2 + 0.05, z - 0.09], colour: GREEN });
      part.box('gloss', [0.2, EAVES, 0.04], { at: [x, EAVES / 2 + 0.05, z + 0.09], colour: GREEN });
      part.box('gloss', [0.04, EAVES, 0.16], { at: [x, EAVES / 2 + 0.05, z], colour: GREEN });
      if (detail > 0) continue;
      for (let rivet = 0; rivet < 9; rivet++) {
        for (const side of [-1, 1]) {
          part.add('metal', new SphereGeometry(0.022, 6, 4), {
            at: [x + side * 0.06, 0.5 + rivet * 0.4, z + 0.115],
            colour: YELLOW,
          });
        }
      }
    }
    part.box('gloss', [RIGHT - LEFT + 0.3, 0.2, 0.1], {
      at: [MIDDLE, EAVES + 0.02, z],
      colour: GREEN,
    });
    // Each truss is a row of triangles.
    if (detail === 2) continue;
    for (let step = 0; step < 6; step++) {
      const [from, to] = [LEFT + step * 0.97, LEFT + (step + 0.5) * 0.97];
      bar(part, 'metal', [from, EAVES + 0.1, z], [to, EAVES + 0.42, z], 0.022, IRON, detail);
      bar(part, 'metal', [to, EAVES + 0.42, z], [from + 0.97, EAVES + 0.1, z], 0.022, IRON, detail);
    }
  }
  // The roof has teeth like a saw: glass faces the light, and tin slopes behind it.
  for (let bay = 0; bay < BAYS; bay++) {
    const z = -bay * BAY;
    const waves = pick(detail, 30, 15, 1);
    const [low, high] = [EAVES + 0.42, EAVES + 1.18];
    const long = Math.hypot(BAY, high - low);
    const pitch = Math.atan2(high - low, BAY);
    for (let wave = 0; wave < waves; wave++) {
      const width = (RIGHT - LEFT + 0.7) / waves;
      part.box('metal', [width * 1.02, 0.05, long + 0.12], {
        at: [
          LEFT - 0.35 + (wave + 0.5) * width,
          (low + high) / 2 + (wave % 2 ? 0.035 : 0),
          z - BAY / 2,
        ],
        turn: [pitch, 0, 0],
        colour: (wave * 7 + bay * 3) % 11 < 3 ? RUST : '#87938f',
        vary: 0.1,
      });
    }
    const panes = pick(detail, 6, 6, 1);
    for (let pane = 0; pane < panes; pane++) {
      const width = (RIGHT - LEFT + 0.3) / panes;
      block(
        part,
        'glow',
        [width - 0.08, high - low - 0.1, 0.04],
        [LEFT - 0.15 + (pane + 0.5) * width, (low + high) / 2, z - 0.04],
        '#ffcf87',
        detail,
      );
      if (detail < 2)
        block(
          part,
          'metal',
          [0.07, high - low, 0.08],
          [LEFT - 0.15 + pane * width, (low + high) / 2, z - 0.04],
          IRON,
          detail,
        );
    }
    for (const x of [LEFT - 0.3, RIGHT + 0.3]) {
      const shape = polygon([
        [0, low],
        [0, high],
        [BAY, low],
      ]);
      part.add('gloss', cutout(shape, 0.05, detail), {
        at: [x + 0.025, 0, z],
        turn: [0, Math.PI / 2, 0],
        colour: GREEN,
      });
    }
    block(
      part,
      'metal',
      [RIGHT - LEFT + 0.75, 0.1, 0.14],
      [MIDDLE, high + 0.03, z - 0.04],
      IRON,
      detail,
    );
  }
  // Gears that mesh, over each end and along the wall behind the train.
  for (const [z, facing] of [
    [0.1, 1],
    [-LENGTH - 0.1, -1],
  ] as const) {
    const face = new Part();
    gear(face, [-1.1, 0.42, 0], 0.62, 14, 0, RUST, detail);
    gear(face, [-0.02, 0.56, 0.02], 0.46, 10, 0.12, YELLOW, detail);
    gear(face, [1.02, 0.4, 0], 0.6, 14, 0.2, IRON, detail);
    gear(face, [1.92, 0.62, 0.02], 0.32, 8, 0, RUST, detail);
    part.join(face, {
      at: [MIDDLE - 0.3 * facing, EAVES + 0.12, z],
      turn: [0, facing > 0 ? 0 : Math.PI, 0],
    });
  }
  // Troughs of ore behind the train.
  for (let bin = 0; bin < 6; bin++) {
    const z = -1.6 - bin * 2.95;
    part.box('metal', [0.42, 0.62, 2.3], {
      at: [LEFT - 0.06, 0.46, z],
      colour: bin % 2 ? RUST : GREEN,
    });
    for (let lump = 0; lump < pick(detail, 14, 7, 3); lump++) {
      const isGold = lump % 5 === 2;
      part.add(
        isGold ? 'gold' : 'matte',
        clump([0.16, 0.13, 0.17], pick(detail, 9, 7, 5), pick(detail, 6, 5, 4), 0.25),
        {
          at: [
            LEFT - 0.12 + ((lump * 0.618) % 1) * 0.16,
            0.82,
            z - 0.95 + (lump / pick(detail, 14, 7, 3)) * 2,
          ],
          colour: isGold ? '#e8b53a' : ORE,
          vary: 0.2,
        },
      );
    }
  }
  if (detail < 2) {
    for (let index = 0; index < 6; index++) {
      // Lamps with tin shades.
      const z = -1.5 - index * 3;
      part.add(
        'metal',
        lathe(
          [
            [0.04, 0.24],
            [0.08, 0.2],
            [0.3, 0.02],
            [0.29, 0],
            [0.06, 0.17],
            [0, 0.18],
          ],
          22,
        ),
        { at: [2.5, EAVES - 0.32, z], colour: GREEN },
      );
      part.add('bulb', new SphereGeometry(0.11, 14, 9), {
        at: [2.5, EAVES - 0.28, z],
        colour: PAINT.bulb,
      });
      bar(part, 'metal', [2.5, EAVES - 0.1, z], [2.5, EAVES + 0.5, z], 0.018, IRON, detail);
    }
    // Pipes with a valve and a dial, along the platform side.
    for (const [y, radius, colour] of [
      [EAVES - 0.2, 0.07, RUST],
      [EAVES - 0.38, 0.045, YELLOW],
    ] as const) {
      part.add(
        'metal',
        tube(
          [
            [RIGHT + 0.12, y, 0],
            [RIGHT + 0.12, y, -LENGTH / 2],
            [RIGHT + 0.12, y, -LENGTH],
          ],
          radius,
          detail,
        ),
        { colour },
      );
    }
    for (const z of [-2.3, -9, -15.7]) {
      part.add('gold', new CylinderGeometry(0.16, 0.16, 0.08, 20), {
        at: [RIGHT + 0.2, EAVES - 0.62, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.brass,
      });
      part.add('gloss', new CylinderGeometry(0.13, 0.13, 0.09, 20), {
        at: [RIGHT + 0.2, EAVES - 0.62, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.white,
      });
      block(
        part,
        'gloss',
        [0.1, 0.1, 0.015],
        [RIGHT + 0.2, EAVES - 0.58, z],
        PAINT.red,
        detail,
        [0.6, 0, 0],
      );
    }
    for (const z of [-1.1, -7.3, -10.9, -16.8]) {
      // Crates with tools.
      part.add('wood', rounded([0.55, 0.5, 0.75], 0.03, detail), {
        at: [3.92, TOP + 0.25, z],
        colour: '#8a6a45',
      });
      for (const shift of [-0.28, 0.28])
        block(part, 'wood', [0.58, 0.53, 0.07], [3.92, TOP + 0.25, z + shift], '#6e5234', detail);
      bar(
        part,
        'wood',
        [3.75, TOP + 0.5, z - 0.2],
        [4.05, TOP + 0.9, z + 0.1],
        0.025,
        '#b48a55',
        detail,
      );
      block(
        part,
        'metal',
        [0.12, 0.1, 0.3],
        [4.06, TOP + 0.92, z + 0.11],
        IRON,
        detail,
        [0, 0, -0.6],
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.6,
} satisfies ModelSource;
