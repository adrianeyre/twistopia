import { Color, Vector3 } from 'three';
import { TAU, upTo } from '../kit/brush.ts';
import { roundCounter, shell, still } from '../kit/comforts.ts';
import { PAINT, bulb } from '../kit/fairground.ts';
import { menuBoard } from '../kit/kiosk.ts';
import { pick } from '../kit/part.ts';
import { Blades } from '../kit/plants.ts';
import { smoothie } from '../kit/snacks.ts';

/** A pineapple with a hatch in it. It serves towards +Z. */
const [SKIN, DEEP, SPINE] = ['#efae2f', '#c97f1c', '#8a5a1c'];
const [SILL, LINTEL, GAP, TOP] = [1.04, 2.0, 0.8, 3.12];
const wide = (y: number) =>
  0.62 + 0.66 * Math.sin(Math.min(1, Math.max(0, (y + 0.42) / 3.85)) * Math.PI) ** 0.72;

export default still((b) => {
  const { part, detail } = b;
  b.turned(
    'matte',
    [0, 0, 0],
    [
      [1.42, 0],
      [1.42, 0.08],
      [1.36, 0.13],
      [0, 0.13],
    ],
    '#e6d3a4',
  );
  shell(b, {
    material: 'matte',
    colour: detail === 2 ? SKIN : DEEP,
    lining: '#ffe08a',
    radius: wide,
    from: 0.13,
    to: TOP,
    window: [GAP, SILL, LINTEL],
    thick: 0.12,
    rows: 26,
  });
  b.can('matte', [0, TOP - 0.02, 0], [wide(TOP) - 0.02, wide(TOP), 0.06], DEEP);
  // Its skin: a diamond with a point in the middle, over and over, along two spirals.
  const rows = pick(detail, 15, 11, 0);
  const around = pick(detail, 18, 14, 1);
  const high = (TOP - 0.2) / Math.max(1, rows);
  for (const row of upTo(rows))
    for (const index of upTo(around)) {
      const y = 0.24 + (row + 0.5) * high;
      const angle = ((index + (row % 2) / 2) / around) * TAU;
      const near = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
      if (near < GAP + 0.14 && y > SILL - 0.1 && y < LINTEL + 0.12) continue;
      const out = wide(y);
      const lean = Math.atan2(wide(y - 0.05) - wide(y + 0.05), 0.1);
      const across = ((TAU * out) / around) * 0.53;
      part.add('gloss', b.gemCone(1, 1, 4), {
        at: [Math.sin(angle) * (out + 0.03), y, Math.cos(angle) * (out + 0.03)],
        turn: [Math.PI / 2 - lean, 0, -angle],
        size: [across, 0.1, high * 1.02],
        colour: new Color(SKIN).lerp(new Color(index % 3 ? '#f7c74a' : '#e0982a'), 0.6).getStyle(),
      });
      if (detail === 0)
        part.add('matte', b.gemCone(0.018, 0.1, 4), {
          at: [Math.sin(angle) * (out + 0.1), y + 0.03, Math.cos(angle) * (out + 0.1)],
          turn: [0.7, angle, 0],
          colour: SPINE,
        });
    }
  // The leaves: rings of blades, each ring steeper than the one outside it.
  const blades = new Blades();
  const rings = [
    [14, 0.62, 0.55, 0.3],
    [12, 0.5, 0.95, 0.27],
    [9, 0.32, 1.3, 0.24],
    [6, 0.14, 1.62, 0.2],
  ] as const;
  for (const [ring, [count, reach, rise, width]] of rings.entries())
    for (const leaf of upTo(pick(detail, count, count, Math.ceil(count / 2)))) {
      const total = pick(detail, count, count, Math.ceil(count / 2));
      const angle = ((leaf + ring * 0.4) / total) * TAU;
      const way = new Vector3(Math.sin(angle), 0, Math.cos(angle));
      const root = way
        .clone()
        .multiplyScalar(0.3 - ring * 0.05)
        .setY(TOP - 0.03);
      const bend = root
        .clone()
        .addScaledVector(way, reach * 0.55)
        .add(new Vector3(0, rise * 0.75, 0));
      const tip = root
        .clone()
        .addScaledVector(way, reach * 1.35)
        .add(new Vector3(0, rise, 0));
      const colour = new Color(['#3f8f45', '#4da04c', '#5fb255', '#78c464'][ring] as string);
      const facing = way.clone().multiplyScalar(-0.6).setY(1).normalize();
      blades.add({ base: root, tip: bend, width, facing, colour, blunt: 0.85 });
      blades.add({
        base: bend,
        tip,
        width: width * 0.85,
        facing,
        colour: colour.clone().multiplyScalar(1.12),
        blunt: 0,
      });
    }
  part.add('leaf', blades.geometry());
  roundCounter(part, b, { radius: wide(1.1) + 0.04, y: 1.1, half: GAP + 0.1, colour: PAINT.pine });
  // Fruit in the back, two blenders, and drinks that are ready.
  b.box('wood', [0, 1.5, -0.75], [1.3, 0.05, 0.3], PAINT.oak);
  if (!b.isNear) return;
  for (const [index, colour] of [
    '#e2483c',
    '#ff9a3c',
    '#8ac44a',
    '#ffd23f',
    '#e2486f',
    '#8a5cb8',
    '#ff9a3c',
  ].entries())
    b.ball('gloss', [-0.54 + index * 0.18, 1.61, -0.75 + (index % 2) * 0.06], 0.092, colour);
  for (const [x, colour] of [
    [-0.3, '#ff9a3c'],
    [0.02, '#e2607a'],
  ] as const) {
    b.can('metal', [x, 1.19, 0.82], [0.1, 0.12, 0.15], '#dfe4e6');
    b.can('gloss', [x, 1.4, 0.82], [0.11, 0.08, 0.27], colour);
    b.can('gloss', [x, 1.55, 0.82], [0.115, 0.115, 0.04], '#2c3338');
  }
  for (const [x, z] of [
    [0.42, 1.18],
    [0.62, 1.05],
    [-0.62, 1.08],
  ] as const)
    part.join(smoothie(detail), { at: [x, 1.1 + 0.07 * 2, z], turn: [0, x * 3, 0], size: 2 });
  menuBoard(part, [1.08, 1.55, 0.82], 0.92, detail);
  for (const index of upTo(6)) {
    const angle = (index - 2.5) * 0.26;
    bulb(
      part,
      [
        Math.sin(angle) * (wide(LINTEL) + 0.03),
        LINTEL - 0.01,
        Math.cos(angle) * (wide(LINTEL) + 0.03),
      ],
      0.04,
      detail,
    );
  }
}, 0.45);
