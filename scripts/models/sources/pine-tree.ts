import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, choose, spread, sweep } from '../kit/plants.ts';

const NEEDLES = ['#2f6b41', '#387849', '#2a6140', '#437f4b'];
const TIPS = ['#4c8c50', '#5a9a58'];
const UP = new Vector3(0, 1, 0);

interface Tier {
  readonly y: number;
  readonly reach: number;
  readonly share: number;
}

const tiers = (count: number): Tier[] =>
  Array.from({ length: count }, (_, index) => {
    const share = index / (count - 1);
    // Tiers sit closer together towards the top, where they are smaller.
    const y = 1.75 + 5.6 * (1 - (1 - share) ** 1.45);
    return { y, reach: 1.52 * ((7.35 - y) / 5.6) ** 0.85 + 0.22, share };
  });

/** How high a bough is at a place along it: out, then drooping, with the tip lifting again. */
const droop = (reach: number, s: number) => reach * (0.12 * s - 0.72 * s * s + 0.22 * s ** 4);

/** A cone with a ragged, drooping edge, seen from above and below. */
function skirt({ y, reach }: Tier, points: number, size: number, light: string, dark: string) {
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];
  const start = random() * 6;
  const top = y + (size > 1 ? reach * 0.5 + 0.16 : reach * 0.42 + 0.14);
  const rim = Array.from({ length: points * 2 }, (_, index) => {
    const angle = start + (index / (points * 2)) * Math.PI * 2;
    const out = reach * size * (index % 2 ? 0.7 : spread(0.94, 1.06));
    return new Vector3(
      Math.sin(angle) * out,
      y + droop(reach, index % 2 ? 0.6 : 0.97) * size,
      Math.cos(angle) * out,
    );
  });
  const [bright, dim] = [new Color(light), new Color(dark)];
  const push = (point: Vector3, facing: Vector3, colour: Color) => {
    positions.push(...point.toArray());
    normals.push(...facing.toArray());
    colours.push(...colour.toArray());
  };
  rim.forEach((point, index) => {
    const next = rim[(index + 1) % rim.length] as Vector3;
    const lean = (at: Vector3) => new Vector3(at.x, reach * 0.8, at.z).normalize();
    const middle = new Vector3(0, top, 0);
    push(middle, lean(point.clone().add(next)), dim);
    push(point, lean(point), index % 2 ? dim : bright);
    push(next, lean(next), index % 2 ? bright : dim);
    const under = new Vector3(0, y + 0.05, 0);
    const down = new Vector3(0, -1, 0);
    for (const corner of [under, next, point]) push(corner, down, dim);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geometry;
}

/** One bough: sprays of needles on both sides of a curved branch. */
function bough(blades: Blades, { y, reach, share }: Tier, angle: number, detail: Detail): void {
  const length = reach * spread(0.88, 1.08);
  const lift = spread(-0.07, 0.07);
  const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
  const side = new Vector3(out.z, 0, -out.x);
  const at = (s: number) =>
    out
      .clone()
      .multiplyScalar(length * s)
      .setY(y + lift + droop(length, s));
  const pairs = Math.max(
    3,
    Math.round(pick(detail, 5.6, 2.1, 0) * length + pick(detail, 2.6, 1.6, 0)),
  );
  const wide = pick(detail, 0.112, 0.24, 0);
  for (let index = 0; index < pairs; index++) {
    const s = 0.14 + (index / pairs) * 0.82;
    const base = at(s);
    const spray = length * 0.44 * (1 - s * 0.62) + 0.06;
    for (const hand of [-1, 1]) {
      const tip = base
        .clone()
        .addScaledVector(side, hand * spray * spread(0.62, 0.8))
        .addScaledVector(out, spray * spread(0.45, 0.7));
      tip.y -= spray * spread(0.25, 0.5);
      blades.add({
        base,
        tip,
        width: wide * spread(0.85, 1.2),
        facing: new Vector3()
          .addScaledVector(out, 0.55)
          .addScaledVector(side, hand * 0.3)
          .add(UP)
          .normalize(),
        colour: new Color(choose(s > 0.6 || share > 0.85 ? TIPS : NEEDLES)).multiplyScalar(
          spread(0.62, 0.8) + s * 0.4,
        ),
        lift: 0.025,
      });
    }
  }
  // Sprays along the top cover the branch and make the pointed end.
  const ridge = pick(detail, 5, 2, 0);
  for (let index = 0; index < ridge; index++) {
    const s = 0.06 + (index / ridge) * 0.78;
    const tip = at(Math.min(1.08, s + 0.36));
    tip.addScaledVector(side, spread(-0.05, 0.05));
    tip.y += index === ridge - 1 ? 0.05 : 0;
    blades.add({
      base: at(s).setY(at(s).y + 0.03),
      tip,
      width: wide * 1.35,
      facing: out.clone().multiplyScalar(0.5).add(UP).normalize(),
      colour: new Color(choose(index === ridge - 1 ? TIPS : NEEDLES)).multiplyScalar(
        0.7 + s * 0.35,
      ),
      lift: 0.05,
    });
  }
}

function tree(detail: Detail): Part {
  const part = new Part();
  part.add(
    'wood',
    sweep({
      path: [
        [0, -0.05, 0],
        [0.02, 0.35, 0],
        [0.03, 2.5, 0.02],
        [0, 5, 0],
        [0, 7.7, 0],
      ],
      rows: pick(detail, 22, 9, 3),
      sides: pick(detail, 14, 8, 5),
      radius: (along, side) => {
        const flare = 0.17 * Math.max(0, 1 - along * 14) ** 2;
        const bark = detail === 0 ? 1 + 0.07 * (side % 2) : 1;
        const roots = 1 + 0.3 * Math.max(0, 1 - along * 12) * Math.cos(side * 2.7);
        return (0.24 * (1 - along) ** 0.8 + 0.015 + flare * roots) * bark;
      },
    }),
    { colour: (_, y) => (y < 0.12 ? '#5a5a38' : '#6b4a35') },
  );
  if (detail === 2) {
    for (const tier of tiers(7)) {
      part.add('leaf', skirt(tier, 7, 1.06, '#4a8a50', '#2f6541'), { vary: 0.05 });
    }
    return part;
  }
  const blades = new Blades();
  let turn = 0;
  for (const tier of tiers(pick(detail, 13, 10, 0))) {
    part.add('leaf', skirt(tier, pick(detail, 9, 6, 0), 0.76, '#34704a', '#234b34'), {
      vary: 0.06,
    });
    const count = Math.round(pick(detail, 14, 10, 0) * (0.4 + 0.6 * (tier.reach / 1.82)));
    turn += 0.7;
    for (let index = 0; index < count; index++) {
      bough(blades, tier, turn + ((index + spread(-0.2, 0.2)) / count) * Math.PI * 2, detail);
    }
  }
  // The young shoot at the very top.
  for (let index = 0; index < pick(detail, 14, 6, 0); index++) {
    const angle = index * 2.4;
    const height = 7.45 + (index / pick(detail, 14, 6, 1)) * 0.34;
    const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    blades.add({
      base: new Vector3(0, height, 0),
      tip: out
        .clone()
        .multiplyScalar(0.17 - index * 0.008)
        .setY(height + 0.17),
      width: pick(detail, 0.07, 0.12, 0),
      facing: out.add(UP).normalize(),
      colour: choose(TIPS),
    });
  }
  part.add('leaf', blades.geometry());
  return part;
}

export default {
  build: (detail) => ({ static: tree(detail) }),
  shading: 0.4,
} satisfies ModelSource;
