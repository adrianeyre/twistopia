import { HEAD_HIGH, HEAD_LOW, bigHead, costume, eyes, front, suit } from '../kit/costumes.ts';
import { blend, egg, limb, mirrored } from '../kit/sculpt.ts';

/** A plump penguin in a woolly hat and scarf, with an ice lolly. */
const [NAVY, WHITE, ORANGE, RED] = ['#28344e', '#fbf8f0', '#f4992b', '#d63a36'];

export default costume((c) => {
  suit(c, { fur: NAVY, belly: WHITE, foot: ORANGE, fat: 0.062 });
  c.form(
    'hips',
    'cloth',
    egg([0, 0.03, -0.07], [0.14, 0.14, 0.125]),
    [-0.18, -0.14, -0.22],
    [0.18, 0.2, 0.08],
    WHITE,
  );
  c.form(
    'hips',
    'cloth',
    limb([0, 0.0, 0.15], [0, -0.06, 0.25], 0.055, 0.015),
    [-0.09, -0.12, 0.07],
    [0.09, 0.09, 0.3],
    NAVY,
  );

  const skull = bigHead(0.198, 0.192, 0.192);
  c.form(
    'head',
    'cloth',
    blend(0.03, skull, limb([0, 0, 0], [0, -0.06, 0], 0.13, 0.15)),
    HEAD_LOW,
    HEAD_HIGH,
    NAVY,
  );
  const face = blend(
    0.03,
    mirrored(egg([0.066, 0.17, -0.08], [0.086, 0.1, 0.119])),
    egg([0, 0.075, -0.075], [0.125, 0.085, 0.124]),
  );
  c.form('head', 'cloth', face, [-0.2, -0.05, -0.24], [0.2, 0.31, 0.02], WHITE);
  eyes(c, face, { x: 0.066, y: 0.175, size: 0.03, iris: '#33251d', lid: NAVY });
  const beak = blend(
    0.02,
    limb([0, 0.125, -0.19], [0, 0.108, -0.275], 0.036, 0.011),
    egg([0, 0.12, -0.19], [0.05, 0.026, 0.04]),
  );
  c.form('head', 'gloss', beak, [-0.08, 0.06, -0.31], [0.08, 0.18, -0.12], ORANGE, 0.7);
  c.line(
    'head',
    'gloss',
    [-0.04, -0.02, 0, 0.02, 0.04].map((x) => [x, 0.113, front(beak, x, 0.113) - 0.0005]),
    0.003,
    '#a8571a',
  );
  c.pair(
    'head',
    'gloss',
    [0.118, 0.105, front(face, 0.118, 0.105) + 0.006],
    [0.026, 0.019, 0.01],
    '#f3a79a',
    [0, -0.7, 0],
  );

  // The hat, with ribs and a bobble.
  const hat = egg([0, 0.21, 0.01], [0.207, 0.165, 0.203]);
  c.form(
    'head',
    'cloth',
    (x, y, z) =>
      Math.max(hat(x, y, z) + Math.cos(Math.atan2(x, z) * 26) * 0.0035, 0.255 - y - z * 0.14),
    [-0.26, 0.19, -0.26],
    [0.26, 0.42, 0.27],
    (_x, y) => (y > 0.31 && y < 0.34 ? WHITE : RED),
  );
  c.hoop('head', 'cloth', 0.193, 0.026, WHITE, {
    at: [0, 0.255, 0.012],
    turn: [Math.PI / 2 - 0.13, 0, 0],
    size: [1, 0.98, 1.1],
  });
  c.blob('head', 'cloth', [0, 0.405, 0.03], 0.05, WHITE);
  c.hoop('chest', 'cloth', 0.13, 0.04, RED, {
    at: [0, 0.43, 0],
    turn: [Math.PI / 2, 0, 0],
    size: [1.15, 1, 1],
  });
  c.form(
    'chest',
    'cloth',
    blend(0.02, limb([0.07, 0.42, -0.16], [0.1, 0.24, -0.205], 0.034, 0.042)),
    [0.0, 0.17, -0.27],
    [0.18, 0.48, -0.1],
    (_x, y) => (Math.floor(y / 0.032) % 2 ? RED : WHITE),
    0.7,
  );

  // A lolly with a bite taken out of it.
  c.box('prop', 'wood', [0.02, 0.14, 0.008], [0, 0.0, 0], '#e3c394');
  const bite = egg([0.045, 0.235, 0], [0.032, 0.032, 0.05]);
  const ice = (x: number, y: number, z: number) =>
    Math.max(
      blend(0.01, limb([0, 0.09, 0], [0, 0.2, 0], 0.045))(x, y, z),
      Math.abs(z) - 0.02,
      0.05 - y,
      -bite(x, y, z),
    );
  c.form(
    'prop',
    'gloss',
    ice,
    [-0.07, 0.03, -0.04],
    [0.07, 0.27, 0.04],
    (_x, y) => (y > 0.18 ? '#ea4a5c' : y > 0.12 ? '#f7c23b' : '#53b7e8'),
    0.6,
  );
});
