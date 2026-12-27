import { circle, upTo } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { pick } from '../kit/part.ts';
import {
  anemone,
  brainCoral,
  clam,
  fish,
  kelp,
  rockArch,
  seaFan,
  sponge,
  staghorn,
  starfish,
  turtle,
} from '../kit/reef.ts';
import { sand, tufts } from '../kit/wild.ts';

/** Coral has grown over an arch of rock, and a turtle swims through it. */
export default still((b) => {
  const { part, detail } = b;
  sand(part, [0, 0, 0], [2.7, 0.22, 2.65], detail);
  part.add('matte', rockArch(1.85, 3.3, 0.4, ['#c9897f', '#9a6a86'], detail));
  // The arch as a curve, to plant things on.
  const on = (share: number, out = 0): [number, number] => {
    const angle = Math.PI * share;
    return [-Math.cos(angle) * (1.85 + out), Math.sin(angle) * (3.3 + out)];
  };
  for (const [share, colour, tip, high] of [
    [0.3, '#ff7a6b', '#ffd9c4', 1.7],
    [0.5, '#ffb13d', '#fff0c0', 2.1],
    [0.68, '#e85c9c', '#ffd0e4', 1.8],
  ] as const) {
    const [x, y] = on(share, 0.38);
    staghorn(part, [x, y, 0], high, colour, tip, detail);
  }
  for (const [share, colour, size, z] of [
    [0.4, '#a05ad0', 1.0, 0.1],
    [0.6, '#ff5f7e', 0.95, -0.1],
    [0.19, '#f2c230', 0.85, 0.3],
    [0.8, '#8f5ad8', 0.9, 0.3],
  ] as const) {
    const [x, y] = on(share, 0.35);
    seaFan(part, [x, y, z], size, share * 2 - 1, colour, detail);
  }
  staghorn(part, [-2.2, 0.1, 1.15], 1.9, '#ff6f91', '#ffe0ea', detail);
  staghorn(part, [2.35, 0.1, -0.9], 2.2, '#ffa13d', '#fff0c0', detail);
  brainCoral(part, [2.05, 0.2, 1.2], 0.52, '#8fd06a', '#4f9a52', detail);
  brainCoral(part, [-2.25, 0.15, -1.2], 0.6, '#f2a0b8', '#c0567e', detail);
  sponge(part, [1.35, 0.1, 1.95], 0.62, '#f4c534', detail);
  sponge(part, [-2.45, 0.1, 0.1], 0.72, '#9a62d8', detail);
  for (const [x, z, high] of [
    [-1.35, -1.75, 2.5],
    [-0.75, -2.1, 3.0],
    [1.5, -1.9, 2.7],
    [0.6, -2.3, 2.2],
  ] as const)
    kelp(part, [x, 0.05, z], high, detail, x);
  // Corals that cling to the front and the sides.
  for (const [share, colour, groove, size] of [
    [0.12, '#ffb13d', '#d9762a', 0.36],
    [0.24, '#5fd0b8', '#2a8a8a', 0.3],
    [0.77, '#ff7a9a', '#c0406a', 0.34],
    [0.9, '#8fd06a', '#4f9a52', 0.38],
    [0.58, '#b184e8', '#7a4fb8', 0.27],
  ] as const) {
    const [x, y] = on(share);
    brainCoral(part, [x, y - 0.1, 0.42 + 0.5 * Math.sin(share * 9)], size, colour, groove, detail);
  }
  clam(part, [-0.75, 0.2, 1.75], 0.62, 0.25, '#5fa8d8', detail);
  if (!b.isNear) return;
  const [ax, ay] = on(0.27, 0.32);
  anemone(part, [ax - 0.1, ay - 0.25, 0.5], 0.42, '#ff7f50', '#ffe2a8', detail);
  anemone(part, [0.55, 0.12, 1.5], 0.4, '#c95fd0', '#ffd6fb', detail);
  starfish(part, [0.25, 0.24, 2.4], 0.26, '#ff6a3c', detail, [0, 0.4, 0]);
  starfish(part, [-1.62, 1.1, 0.66], 0.24, '#ffd23f', detail, [1.45, 0, 0]);
  // Clownfish by the anemones. Each hangs in the drained sea, as fish here do.
  for (const [index, [x, y, z]] of (
    [
      [-1.15, 3.35, 0.95],
      [-0.55, 3.0, 0.85],
      [0.95, 0.95, 1.6],
      [0.35, 1.2, 1.35],
      [1.1, 2.75, 0.7],
    ] as const
  ).entries())
    part.join(fish('#ff7a1f', '#ffffff', detail), {
      at: [x, y, z],
      turn: [0, 0.6 + index * 0.7, 0.05],
      size: 0.6,
    });
  part.join(turtle(detail), { at: [0, 1.95, 0.35], turn: [0.12, 0.7, 0.15], size: 0.85 });
  for (const [index, [x, , z]] of circle(pick(detail, 9, 5, 0), 0.22).entries())
    b.part.add('glass', b.gemBall(0.05 + (index % 3) * 0.02, 9, 6), {
      at: [-0.7 + x, 0.95 + index * 0.27, 1.45 + z],
      colour: '#d6fbff',
    });
  tufts(
    part,
    upTo(5).map((index) => [-1.9 + index * 0.95, 0.05, 2.35 - (index % 2) * 0.3] as const),
    detail,
  );
}, 0.35);
