import { HALF, TAU, circle, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { cactus, longhorn, pumpTower, pumpWheel } from '../kit/explore-desert.ts';
import { pick } from '../kit/part.ts';
import { cartWheel, heap, slates } from '../kit/zones.ts';

/** A tank of staves on four legs, with a wind pump and a trough. */
const [WOOD, DARK, IRON] = ['#a8683a', '#6f4527', '#4a4c52'];
const [X, Z, FLOOR, HIGH] = [-0.75, -0.5, 4.1, 2.3];

export default still((b) => {
  const { part, detail } = b;
  heap(part, [2.9, 0.16, 2.9], ['#c98a55', '#a86f42'], detail);
  const leg = (sx: number, sz: number, y: number): Point => {
    const half = 1.42 - (y / FLOOR) * 0.42;
    return [X + sx * half, y, Z + sz * half];
  };
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  for (const [index, [sx, sz]] of corners.entries()) {
    b.rod('wood', leg(sx, sz, 0), leg(sx, sz, FLOOR), 0.13, DARK);
    const [nx, nz] = corners[(index + 1) % 4] as readonly [number, number];
    for (const y of [1.55, 3.0]) b.rod('wood', leg(sx, sz, y), leg(nx, nz, y), 0.07, WOOD);
    if (!b.isNear) continue;
    b.rod('wood', leg(sx, sz, 0.25), leg(nx, nz, 1.5), 0.045, WOOD);
    b.rod('wood', leg(nx, nz, 1.6), leg(sx, sz, 2.95), 0.045, WOOD);
    b.can('matte', leg(sx, sz, 0.12), [0.2, 0.26, 0.24], '#b7a083');
  }
  for (const side of [-1, 1])
    b.box('wood', [X, FLOOR + 0.02, Z + side * 0.85], [2.9, 0.18, 0.2], DARK);
  b.can('wood', [X, FLOOR + 0.17, Z], [1.55, 1.55, 0.12], WOOD);
  // The tank: staves of slightly different browns, with iron bands.
  const staves = pick(detail, 30, 18, 0);
  const tank = FLOOR + 0.23;
  b.can('wood', [X, tank + HIGH / 2, Z], [1.27, 1.33, HIGH], detail === 2 ? WOOD : DARK);
  for (const index of upTo(staves)) {
    const angle = (index / staves) * TAU;
    b.box(
      'wood',
      [X + Math.sin(angle) * 1.31, tank + HIGH / 2, Z + Math.cos(angle) * 1.31],
      [(TAU * 1.31) / staves - 0.018, HIGH, 0.09],
      index % 3 ? WOOD : '#94582f',
      [-0.026, angle, 0],
      0.12,
    );
  }
  for (const y of [0.25, 0.85, 1.5, 2.1])
    b.hoop('metal', [X, tank + y, Z], [1.385 - y * 0.024, 0.032], IRON, [HALF, 0, 0]);
  if (b.isNear)
    slates(
      part,
      [X, tank + HIGH - 0.06, Z],
      { radius: 1.62, high: 0.95, rows: 7, colour: '#8d5b36' },
      detail,
    );
  else b.cone('wood', [X, tank + HIGH + 0.42, Z], [1.62, 0.95], '#8d5b36');
  b.ball('metal', [X, tank + HIGH + 0.95, Z], 0.11, IRON);
  // A drop of water on the front in blue, for anybody who cannot tell what this is.
  b.box('wood', [X, tank + 1.18, Z + 1.4], [1.0, 1.0, 0.07], '#f1e3c4');
  if (b.isNear) {
    b.ball('gloss', [X, tank + 1.06, Z + 1.44], [0.24, 0.24, 0.04], '#2f8fd0');
    b.part.add('gloss', b.gemCone(0.212, 0.42, 24), {
      at: [X, tank + 1.38, Z + 1.44],
      size: [1, 1, 0.18],
      colour: '#2f8fd0',
    });
    b.ball('gloss', [X - 0.09, tank + 1.02, Z + 1.475], [0.05, 0.09, 0.02], '#d6f0ff', [0, 0, 0.4]);
    // A ladder up one side.
    for (const x of [-0.22, 0.22])
      b.rod('wood', [X - 1.72, 0, Z + x], [X - 1.42, tank + HIGH, Z + x], 0.035, WOOD);
    for (const rung of upTo(15)) {
      const y = 0.35 + rung * 0.42;
      b.rod(
        'wood',
        [X - 1.72 + (y / 6.7) * 0.3, y, Z - 0.22],
        [X - 1.72 + (y / 6.7) * 0.3, y, Z + 0.22],
        0.024,
        DARK,
      );
    }
  }
  // The spout, its leak, and the trough that catches it.
  b.hose(
    'metal',
    [
      [X + 0.3, FLOOR + 0.12, Z + 1.0],
      [X + 0.32, 3.7, Z + 1.7],
      [X + 0.32, 2.7, Z + 2.05],
      [X + 0.32, 2.15, Z + 2.1],
    ],
    0.11,
    IRON,
  );
  if (b.isNear)
    for (const y of [1.85, 1.45, 1.0])
      b.ball('water', [X + 0.32, y, Z + 2.1], [0.03, 0.06, 0.03], '#8fd2f2');
  b.box('wood', [X + 0.32, 0.3, Z + 2.15], [1.7, 0.48, 0.62], WOOD);
  b.box('water', [X + 0.32, 0.545, Z + 2.15], [1.56, 0.02, 0.48], '#5fb3dc');
  if (b.isNear)
    for (const x of [-0.6, 0.6])
      b.box('metal', [X + 0.32 + x, 0.3, Z + 2.15], [0.06, 0.5, 0.65], IRON);
  // The wind pump. Its wheel faces the path.
  part.join(pumpTower(4.6, detail), { at: [1.95, 0.05, -0.95], size: 0.98 });
  part.join(pumpWheel(1.0, detail), { at: [1.95, 4.75, -0.58] });
  // What lies about.
  cactus(part, [2.15, 0.05, 1.35], 1.7, detail, 2, 0.4);
  if (!b.isNear) return;
  cartWheel(part, [X - 1.45, 0.72, Z + 2.0], 0.62, detail);
  part.join(longhorn(detail), { at: [X - 0.45, 3.02, Z + 1.24], size: 0.6 });
  for (const [x, , z] of circle(5, 0.32))
    b.ball('matte', [1.2 + x, 0.1, 1.95 + z], [0.16, 0.11, 0.14], '#9c6b48');
}, 0.35);
