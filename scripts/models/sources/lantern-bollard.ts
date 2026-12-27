import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, finial, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { crisp, sweep } from '../kit/plants.ts';

const IRON = '#23423a';
const [LOW, HIGH] = [0.66, 0.9];

function bollard(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 24, 12, 6);
  part.add(
    'metal',
    lathe(
      detail === 2
        ? [
            [0.17, 0],
            [0.1, 0.16],
            [0.09, 0.56],
            [0.15, 0.66],
            [0, 0.665],
          ]
        : crisp(
            [
              [0.175, 0],
              [0.175, 0.05],
              [0.155, 0.07],
              [0.15, 0.12],
              [0.105, 0.16],
              [0.092, 0.2],
              [0.085, 0.5],
              [0.1, 0.52],
              [0.1, 0.545],
              [0.088, 0.565],
              [0.13, 0.615],
              [0.155, 0.625],
              [0.155, 0.655],
              [0.14, 0.665],
              [0, 0.67],
            ],
            0.004,
          ),
      sides,
    ),
    { colour: IRON },
  );
  part.add(
    'bulb',
    detail === 2
      ? new CylinderGeometry(0.115, 0.115, HIGH - LOW, 6, 1, true)
      : lathe(
          [
            [0.075, 0],
            [0.098, 0.03],
            [0.106, 0.12],
            [0.098, 0.21],
            [0.075, 0.245],
          ],
          sides,
        ),
    { at: [0, detail === 2 ? (LOW + HIGH) / 2 : LOW, 0], colour: '#ffe9b8' },
  );
  // The hat: a wide brim, then a small dome.
  part.add(
    'metal',
    lathe(
      detail === 2
        ? [
            [0.05, HIGH - 0.01],
            [0.18, HIGH],
            [0.07, 1.0],
            [0, 1.09],
          ]
        : crisp(
            [
              [0.05, HIGH - 0.012],
              [0.15, HIGH - 0.012],
              [0.178, HIGH - 0.006],
              [0.182, HIGH + 0.01],
              [0.16, HIGH + 0.028],
              [0.12, HIGH + 0.06],
              [0.085, HIGH + 0.1],
              [0.05, HIGH + 0.122],
              [0, HIGH + 0.13],
            ],
            0.004,
          ),
      sides,
    ),
    { colour: IRON },
  );
  if (detail === 2) return part;

  finial(part, [0, HIGH + 0.115, 0], 0.052, detail);
  for (const [y, radius] of [
    [0.53, 0.1],
    [0.642, 0.156],
    [HIGH + 0.002, 0.181],
  ] as const) {
    part.add(
      'gold',
      lathe(
        [
          [radius - 0.01, -0.012],
          [radius + 0.006, -0.007],
          [radius + 0.006, 0.007],
          [radius - 0.01, 0.012],
        ],
        sides,
      ),
      { at: [0, y, 0], colour: PAINT.gold },
    );
  }
  // The cage bows out round the glass, tied by a ring in the middle.
  const bars = pick(detail, 8, 6, 0);
  for (let index = 0; index < bars; index++) {
    const angle = ((index + 0.5) / bars) * Math.PI * 2;
    const at = (radius: number, y: number) =>
      [Math.sin(angle) * radius, y, Math.cos(angle) * radius] as const;
    part.add(
      'metal',
      sweep({
        path: [
          at(0.122, LOW),
          at(0.137, LOW + 0.06),
          at(0.14, 0.78),
          at(0.137, 0.84),
          at(0.122, HIGH),
        ],
        rows: pick(detail, 8, 4, 0),
        sides: pick(detail, 6, 4, 0),
        radius: () => 0.0085,
      }),
      { colour: IRON },
    );
    if (detail === 0) {
      part.add('gold', new SphereGeometry(0.0135, 8, 6), {
        at: at(0.142, 0.78),
        colour: PAINT.gold,
      });
      // Raised ribs down the post.
      part.box('metal', [0.012, 0.27, 0.014], {
        at: at(0.09, 0.35),
        turn: [0, angle, 0],
        colour: '#2d5348',
      });
    }
  }
  part.add(
    'metal',
    lathe(
      [
        [0.134, 0.773],
        [0.146, 0.773],
        [0.146, 0.787],
        [0.134, 0.787],
        [0.134, 0.773],
      ],
      sides,
    ),
    { colour: IRON },
  );
  return part;
}

export default {
  build: (detail) => ({ static: bollard(detail) }),
  shading: 0.35,
} satisfies ModelSource;
