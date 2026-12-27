import { CylinderGeometry } from 'three';
import { bar, beam } from '../kit/fairground.ts';
import { FALCON, FALCON_ENDS, FALCON_PLUMES, banner, perch } from '../kit/falconry.ts';
import { character } from '../kit/figures.ts';
import { birdOfPrey } from '../kit/hanging.ts';
import { bush, tree, tufts } from '../kit/landscape.ts';
import { battlements, coneRoof, drum, ground, litWindow, rubble } from '../kit/masonry.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** The tower of an old falconer, who stands on his balcony to call his birds home. */
const STONES = ['#c7ad82', '#b89c70', '#d4bd94', '#a98f68'];
const [OAK, CLOTH] = ['#5b4030', '#8c3a2a'];
const TILES = ['#a8492f', '#8f3b26', '#bb5a3a'];
const BIRD = { head: FALCON, plumes: FALCON_PLUMES, ends: FALCON_ENDS, legs: '#e8b23a' };

function tower(detail: Detail): Part {
  const part = new Part();
  ground(part, [6.3, 6.3], ['#7f9a52', '#a08c60'], detail);
  drum(
    part,
    { at: [0, 0.1, 0], radius: [2.7, 2.15], height: 13, course: 0.62, colours: STONES },
    detail,
  );
  const sides = pick(detail, 30, 18, 10);
  for (const [y, radius, high] of [
    [0.1, 3.05, 0.8],
    [6, 2.62, 0.32],
    [12.3, 2.5, 0.5],
  ] as const)
    part.add('matte', new CylinderGeometry(radius, radius + 0.12, high, sides), {
      at: [0, y + high / 2, 0],
      colour: '#dcc69e',
    });
  // The balcony goes all the way round on carved brackets.
  const deck = 12.9;
  for (let bracket = 0; bracket < 10; bracket++) {
    const angle = (bracket / 10) * Math.PI * 2;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    beam(part, [cos * 2.1, 11.3, sin * 2.1], [cos * 3.7, deck - 0.1, sin * 3.7], 0.24, OAK);
    beam(part, [cos * 2, deck - 0.12, sin * 2], [cos * 4, deck - 0.12, sin * 4], 0.24, OAK);
  }
  part.add('wood', new CylinderGeometry(4, 4, 0.2, sides), {
    at: [0, deck + 0.08, 0],
    colour: '#a98055',
  });
  battlements(part, [0, deck + 0.95, 0], 3.86, [0.6, 0.12, 0.2], [OAK, '#6a4c38'], detail);
  const posts = pick(detail, 22, 14, 8);
  for (let post = 0; post < posts; post++) {
    const angle = (post / posts) * Math.PI * 2;
    bar(
      part,
      'wood',
      [Math.cos(angle) * 3.86, deck, Math.sin(angle) * 3.86],
      [Math.cos(angle) * 3.86, deck + 1.02, Math.sin(angle) * 3.86],
      0.05,
      OAK,
      detail,
    );
  }
  for (let step = 0; step < pick(detail, 48, 24, 12); step++) {
    const count = pick(detail, 48, 24, 12);
    const [a, b] = [(step / count) * Math.PI * 2, ((step + 1.05) / count) * Math.PI * 2];
    bar(
      part,
      'wood',
      [Math.cos(a) * 3.86, deck + 1.06, Math.sin(a) * 3.86],
      [Math.cos(b) * 3.86, deck + 1.06, Math.sin(b) * 3.86],
      0.07,
      OAK,
      detail === 0 ? 1 : 2,
    );
  }
  // The room at the top, with a wide arch for the birds on every side.
  drum(
    part,
    {
      at: [0, deck, 0],
      radius: [1.9, 1.9],
      height: 2.5,
      course: 0.45,
      colours: ['#f1e3c4', '#e6d5b0'],
    },
    detail === 0 ? 1 : 2,
  );
  coneRoof(part, [0, deck + 2.45, 0], 2.75, 4.2, TILES, detail);
  for (const [angle, y, wide, high] of [
    [0.5, 2, 0.9, 1.9],
    [2.5, 3.2, 0.8, 1.8],
    [4.4, 2.4, 0.9, 1.9],
    [1.4, 7.4, 0.7, 1.6],
    [3.4, 8.2, 0.7, 1.6],
    [5.5, 7.6, 0.7, 1.6],
  ] as const)
    litWindow(
      part,
      [0, y, 0],
      angle,
      2.7 - (0.55 * y) / 13,
      [wide, high],
      { frame: '#dcc69e', light: '#ffdf9a', pointed: false },
      detail,
    );
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5])
    litWindow(
      part,
      [0, deck + 0.25, 0],
      angle,
      1.9,
      [1, 1.7],
      { frame: OAK, light: '#ffdf9a', pointed: false },
      detail,
    );
  for (const angle of [1, 3.05, 5.15])
    banner(
      part,
      [Math.cos(angle) * 2.72, 6, Math.sin(angle) * 2.72],
      [1.1, 2.8],
      Math.PI / 2 - angle,
      { cloth: CLOTH, trim: '#f0c25a' },
      detail,
    );
  // He looks towards the rails, which go past on the left as the tower sees it.
  const man = new Part();
  character(
    man,
    {
      skin: '#c98f6a',
      coat: '#5f7a4a',
      trim: '#f0c25a',
      legs: '#5b4030',
      boots: '#3a2a20',
      hair: '#e8e4da',
      beard: true,
      hat: 'scarf',
      hatColour: CLOTH,
    },
    [
      [-0.34, 0.95, 0.12],
      [0.62, 1.52, 0.42],
    ],
    detail,
    'matte',
  );
  man.join(birdOfPrey(BIRD, detail === 0 ? 1 : 2), {
    at: [0.62, 2.02, 0.42],
    turn: [0.35, -0.5, 0],
    size: 0.62,
  });
  part.join(man, { at: [-3.05, deck + 0.18, 0.5], turn: [0, -Math.PI / 2, 0], size: 1.25 });
  // One bird lands on the very top, and others wait on their perches.
  bar(part, 'gold', [0, deck + 6.5, 0], [0, deck + 7, 0], 0.09, '#d9a92f', detail);
  part.join(birdOfPrey(BIRD, detail === 0 ? 1 : 2), {
    at: [0, deck + 7.35, 0],
    turn: [0.2, 2.2, 0],
    size: 0.95,
  });
  for (const angle of [0.75, 2.3, 4]) {
    const [cos, sin] = [Math.cos(angle) * 3.2, Math.sin(angle) * 3.2];
    perch(part, [cos, deck + 0.18, sin], 0.75, detail);
    if (detail < 2)
      part.join(birdOfPrey(BIRD, 2), {
        at: [cos, deck + 1.38, sin],
        turn: [0.3, -angle - Math.PI / 2, 0],
        size: 0.45,
      });
  }
  // A door, steps, and the garden.
  const door = new Part();
  litWindow(
    door,
    [0, 0.5, 0],
    Math.PI / 2,
    2.72,
    [1.25, 2.3],
    { frame: '#dcc69e', light: '#6b4630', pointed: false },
    detail,
  );
  part.join(door);
  for (let step = 0; step < 3; step++)
    part.box('matte', [2 - step * 0.2, 0.18, 0.4], {
      at: [0, 0.18 + step * 0.17, 4.2 - step * 0.36],
      colour: '#dcc69e',
    });
  tree(part, 'pine', [-4.5, 0.1, -3.6], 4.8, detail);
  tree(part, 'pine', [4.6, 0.1, -3.2], 3.8, detail);
  for (const [x, z, size] of [
    [3.9, 3.6, 1],
    [-4.3, 3.2, 1.1],
    [-3.4, 4.4, 0.8],
    [0.4, -4.8, 0.9],
  ] as const)
    bush(part, [x, 0.1, z], size, detail);
  rubble(
    part,
    [
      [4.8, 1.2, 0.7],
      [-4.9, -0.6, 0.6],
      [2.2, -4.9, 0.6],
      [-2, 5.2, 0.45],
    ],
    STONES,
    detail,
  );
  tufts(
    part,
    Array.from(
      { length: 22 },
      (_, index) =>
        [
          Math.cos(index * 2.4) * (3.8 + (index % 4) * 0.45),
          0.12,
          Math.sin(index * 2.4) * (3.8 + (index % 4) * 0.45),
        ] as const,
    ),
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: tower(detail) }),
  shading: 0.5,
} satisfies ModelSource;
