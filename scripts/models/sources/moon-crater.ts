import { Color, CylinderGeometry, IcosahedronGeometry } from 'three';
import { bar, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { star, plaque } from '../kit/round.ts';
import { faceted } from '../kit/scenery.ts';
import { TURN } from '../kit/shows.ts';
import type { Point } from '../kit/shows.ts';
import { lumps } from '../kit/wild.ts';
import { MOON_DUST, rubble } from '../kit/zones.ts';

/** How high the ground is, for a place from the middle to the edge. A bowl with a raised rim. */
const height = (out: number, angle: number): number => {
  const rim = 0.62 + 0.03 * Math.sin(angle * 3 + 0.6);
  const lift = 0.44 + 0.09 * Math.sin(angle * 2 + 1) + 0.04 * Math.sin(angle * 5);
  if (out < rim) return 0.05 + (lift - 0.05) * (out / rim) ** 3;
  return lift * (1 - (out - rim) / (1 - rim)) ** 1.6;
};

function crater(detail: Detail): Part {
  const part = new Part();
  const [pale, dark, burnt] = [...MOON_DUST, '#5c5570'].map((tone) => new Color(tone)) as [
    Color,
    Color,
    Color,
  ];
  part.add(
    'matte',
    sheet(pick(detail, 60, 30, 14), pick(detail, 18, 9, 5), (u, v): Point => {
      const [angle, out] = [u * TURN, 1 - v];
      const edge = 1.3 + 0.07 * Math.sin(angle * 3 + 1) + 0.03 * Math.sin(angle * 8);
      const rough = detail === 2 ? 0 : lumps(angle * 1.5, out * 3, 1, 0.5) * 0.025 * (1 - out);
      return [
        Math.sin(angle) * out * edge,
        height(out, angle) + rough - 0.012,
        Math.cos(angle) * out * edge,
      ];
    }),
    {
      colour: (x, y, z) => {
        const out = Math.hypot(x, z) / 1.3;
        const tone = pale.clone().lerp(dark, 0.5 + 0.5 * lumps(x, y, z, 0.24));
        // Scorched near the middle, with rays of pale dust thrown out over the rim.
        const ray = Math.max(0, Math.sin(Math.atan2(x, z) * 9)) * Math.max(0, out - 0.5);
        tone.lerp(burnt, Math.max(0, 0.9 - out * 1.7));
        return tone.lerp(new Color('#efecf5'), Math.min(0.7, ray * 1.5));
      },
    },
  );
  // The meteor that made it is still hot, and glows through its cracks.
  const rock = (size: number) => faceted(new IcosahedronGeometry(size, pick(detail, 5, 3, 0)));
  const stone = rock(0.36);
  const place = stone.getAttribute('position');
  const core = new Color('#2f2b3c');
  for (let index = 0; index < place.count; index++) {
    const [x, y, z] = [place.getX(index), place.getY(index), place.getZ(index)];
    const cut = Math.abs(lumps(x * 2, y * 2, z * 2, 0.36));
    const push = detail === 2 ? 1 : cut < 0.13 ? 0.84 : 1 + lumps(z, x, y, 0.3) * 0.12;
    place.setXYZ(index, x * push * 1.12, y * push * 0.92, z * push);
  }
  stone.computeVertexNormals();
  part.add('matte', stone, { at: [0.02, 0.24, 0], colour: () => core, vary: 0.05 });
  part.add('glow', rock(detail === 2 ? 0.37 : 0.322), {
    at: [0.02, 0.24, 0],
    turn: [0.6, 0.6, 0],
    colour: '#ff7a2c',
  });
  rubble(
    part,
    [
      [-0.98, 0.5, 0.13],
      [-1.12, 0.32, 0.07],
      [0.5, 1.02, 0.1],
      [1.1, -0.3, 0.14],
      [0.95, -0.62, 0.08],
      [-0.4, -1.12, 0.12],
      [0.2, 1.18, 0.06],
    ],
    ['#a8a3ba', '#8d88a2', '#bab5c9'],
    detail,
  );
  // A flag on the rim. There is no wind on a moon, so a rod holds it out.
  const [x, z] = [-0.62, -0.62];
  bar(part, 'metal', [x, 0.2, z], [x, 2.1, z], 0.022, '#e6eaf2', detail);
  bar(part, 'metal', [x, 2.02, z], [x + 0.92, 2.02, z], 0.014, '#e6eaf2', detail);
  for (const flip of [false, true])
    part.add(
      'gloss',
      sheet(
        pick(detail, 18, 9, 2),
        pick(detail, 5, 2, 1),
        (u, v): Point => [
          x + 0.02 + u * 0.88,
          2.01 - v * 0.56,
          z + Math.sin(u * 9 + v) * 0.022 * (0.3 + v),
        ],
        flip,
      ),
      { colour: (_, y) => (Math.abs(y - 1.73) < 0.02 ? '#7d6bff' : '#6a57ee') },
    );
  if (detail < 2)
    part.add('gold', plaque(star(5, 0.17, 0.075), 0.075, detail), {
      at: [x + 0.46, 1.73, z],
      colour: '#ffd34d',
    });
  part.add('metal', new CylinderGeometry(0.05, 0.07, 0.08, pick(detail, 12, 7, 4)), {
    at: [x, 0.32, z],
    colour: '#5b6278',
  });
  return part;
}

export default {
  build: (detail) => ({ static: crater(detail) }),
  shading: 0.4,
} satisfies ModelSource;
