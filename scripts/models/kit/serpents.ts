import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { cutout, polygon } from './buildings.ts';
import type { Flat, Point } from './coaster.ts';
import { tube } from './fairground.ts';
import { eyes } from './hanging.ts';
import { Part, between, pick } from './part.ts';
import type { Detail } from './part.ts';
import { Blades } from './plants.ts';
import { blend, carve, egg, limb, mirrored, sculpt, slab } from './sculpt.ts';

/** Serpents and dragons: heads that roar, and long bodies covered in scales. */

export interface Hide {
  readonly back: string;
  readonly side: string;
  readonly belly: string;
}

export interface Body {
  readonly path: readonly Point[];
  /** Half its thickness, for a place along it from 0 to 1. */
  readonly radius: (along: number) => number;
  readonly hide: Hide;
  /** Which way the belly faces. Straight down, unless it says something else. */
  readonly under?: Point;
  /** A row of spines down the back: their height, for a place along it from 0 to 1. */
  readonly spines?: { readonly high: (along: number) => number; readonly colour: string };
}

/** A long body along a curve, with scales on its back and wide plates under it. */
export function scaly(part: Part, look: Body, detail: Detail): void {
  const { path, radius, hide, under = [0, -1, 0], spines } = look;
  const curve = new CatmullRomCurve3(path.map((point) => new Vector3(...point)));
  const long = curve.getLength();
  const sides = pick(detail, 18, 10, 6);
  const thick = radius(0.35);
  const rows = Math.max(
    4,
    Math.round(long / ((Math.PI * 2 * thick) / sides) / pick(detail, 1, 1.4, 2.4)),
  );
  const [positions, colours, faces] = [[] as number[], [] as number[], [] as number[]];
  const [back, side, belly] = [new Color(hide.back), new Color(hide.side), new Color(hide.belly)];
  const paint = new Color();
  const down = new Vector3(...under);
  const frame = (along: number) => {
    const forward = curve.getTangentAt(along);
    const low = down.clone().addScaledVector(forward, -down.dot(forward));
    // Where the body runs straight along that way, any other will do.
    if (low.lengthSq() < 0.01) low.set(0, 0, 1).addScaledVector(forward, -forward.z);
    low.normalize();
    return {
      at: curve.getPointAt(along),
      low,
      across: new Vector3().crossVectors(forward, low),
      forward,
    };
  };
  for (let row = 0; row <= rows; row++) {
    const along = row / rows;
    const { at, low, across } = frame(along);
    for (let index = 0; index <= sides; index++) {
      const angle = ((index + (row % 2) * 0.5) / sides) * Math.PI * 2;
      const isBelly = Math.cos(angle) > 0.55;
      const raised =
        detail === 2 ? 1 : isBelly ? (row % 2 ? 1.02 : 0.96) : (row + index) % 2 ? 1.045 : 0.965;
      const out = radius(along) * raised;
      const point = at
        .clone()
        .addScaledVector(low, Math.cos(angle) * out)
        .addScaledVector(across, Math.sin(angle) * out);
      positions.push(point.x, point.y, point.z);
      if (isBelly) paint.copy(belly).multiplyScalar(row % 2 ? 1 : 0.82);
      else
        paint.copy(back).lerp(side, (Math.cos(angle) + 1) * 0.55 + ((row + index) % 2 ? 0.22 : 0));
      colours.push(paint.r, paint.g, paint.b);
      if (row === rows || index === sides) continue;
      const a = row * (sides + 1) + index;
      faces.push(a, a + 1, a + sides + 1, a + 1, a + sides + 2, a + sides + 1);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(positions, 3));
  shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  part.add('gloss', shape);
  if (!spines) return;
  const count = Math.round(long / (thick * pick(detail, 0.7, 1.1, 2.4)));
  const turn = new Quaternion();
  for (let index = 0; index < count; index++) {
    const along = (index + 0.5) / count;
    const high = spines.high(along);
    if (high < 0.02) continue;
    const { at, low, forward } = frame(along);
    const foot = at.clone().addScaledVector(low, -radius(along) * 0.86);
    const tip = foot
      .clone()
      .addScaledVector(low, -high)
      .addScaledVector(forward, high * 0.45);
    const { length, at: middle } = between([foot.x, foot.y, foot.z], [tip.x, tip.y, tip.z]);
    const cone = new ConeGeometry(high * 0.34, length, pick(detail, 6, 4, 3));
    cone.scale(0.45, 1, 1);
    // Thin from side to side, and wide along the back.
    const up = tip.clone().sub(foot).normalize();
    const sideways = new Vector3().crossVectors(up, forward).normalize();
    turn.setFromRotationMatrix(basis(sideways, up));
    cone.applyQuaternion(turn);
    part.add('gloss', cone, { at: middle as Point, colour: spines.colour, vary: 0.08 });
  }
}

const basis = (right: Vector3, up: Vector3) => {
  const back = new Vector3().crossVectors(right, up);
  return new Matrix4().makeBasis(right, up, back);
};

export interface SerpentLook extends Hide {
  readonly eye: string;
  /** Straight horns, or branched ones like a stag's. */
  readonly horns: 'spikes' | 'antlers';
  readonly horn: string;
  /** Fans of skin behind the jaws. */
  readonly frill?: string;
  /** Long whiskers from the snout, and a beard. */
  readonly whiskers?: string;
  /** Hair that streams back from the head: its colours. */
  readonly mane?: readonly string[];
  /** How wide the mouth is open, from 0 to 1. */
  readonly roar?: number;
}

/** A head that looks along -Z, about 0.55 m across. Its neck joins at the back, round z = 0.3. */
export function serpentHead(look: SerpentLook, detail: Detail): Part {
  const { back, side, belly, eye, horn, horns, frill, whiskers, mane, roar = 1 } = look;
  const part = new Part();
  const cell = pick(detail, 0.032, 0.055, 0.12);
  const top = blend(
    0.07,
    egg([0, 0.02, 0.02], [0.25, 0.19, 0.32]),
    limb([0, 0, -0.2], [0, -0.03, -0.62], 0.17, 0.125),
    mirrored(egg([0.075, 0.075, -0.68], [0.06, 0.05, 0.075])),
    mirrored(limb([0.13, 0.16, 0.02], [0.13, 0.115, -0.3], 0.065, 0.035)),
    limb([0, 0, 0.1], [0, -0.03, 0.42], 0.21, 0.2),
  );
  part.add(
    'gloss',
    sculpt(
      carve(0.03, top, slab([0, -0.22, -0.55], [0.4, 0.1, 0.45], 0.03)),
      [-0.4, -0.36, -0.86],
      [0.4, 0.34, 0.72],
      cell,
      (x, y, z) => {
        const spot = Math.sin(x * 46) * Math.sin(z * 46) * Math.cos(y * 40);
        return y < -0.085 && z > -0.1 ? belly : y > 0.1 || spot > 0.32 ? back : side;
      },
    ),
  );
  const drop = 0.1 + roar * 0.2;
  part.add(
    'gloss',
    sculpt(
      blend(
        0.05,
        limb([0, -0.14, 0.12], [0, -0.1 - drop, -0.52], 0.145, 0.085),
        mirrored(limb([0.12, -0.08, 0.1], [0.09, -0.08 - drop * 0.9, -0.42], 0.07, 0.045)),
      ),
      [-0.32, -0.6, -0.7],
      [0.32, 0.12, 0.34],
      cell,
      (_x, y, z) => (y > -0.075 - ((0.12 - z) / 0.64) * drop ? '#b5383f' : belly),
    ),
  );
  eyes(part, [0.175, 0.095, -0.2], 0.056, eye, detail);
  if (detail < 2) {
    for (const sign of [-1, 1]) {
      part.add('gloss', new ConeGeometry(0.022, 0.02, 6), {
        at: [sign * 0.085, 0.105, -0.735],
        turn: [-1.2, 0, 0],
        colour: '#2a1a1c',
      });
      const teeth = pick(detail, 7, 4, 0);
      for (let index = 0; index < teeth; index++) {
        const z = -0.7 + (index / teeth) * 0.5;
        const long = index === 1 ? 0.13 : 0.075;
        part.add('gloss', new ConeGeometry(0.02, long, 5), {
          at: [sign * (0.095 + index * 0.007), -0.125 - long / 2, z],
          turn: [Math.PI, 0, 0],
          colour: '#f6f0dc',
        });
        if (index % 2 === 0)
          part.add('gloss', new ConeGeometry(0.018, 0.075, 5), {
            at: [
              sign * 0.075,
              -0.05 - drop * (1 - index / teeth) * 0.95,
              -0.5 + (index / teeth) * 0.42,
            ],
            colour: '#f6f0dc',
          });
      }
      // A tongue with two points.
      part.add(
        'gloss',
        tube(
          [
            [0, -0.12, 0],
            [0, -0.12 - drop * 0.45, -0.4],
            [sign * 0.02, -0.12 - drop * 0.4, -0.66],
            [sign * 0.07, -0.16 - drop * 0.6, -0.86],
          ],
          0.022,
          detail,
        ),
        { colour: '#e0566a' },
      );
    }
  }
  for (const sign of [-1, 1]) {
    if (horns === 'spikes') {
      for (const [x, y, z, long] of [
        [0.13, 0.16, 0.12, 0.42],
        [0.2, 0.08, 0.14, 0.28],
      ] as const)
        part.add(
          'gloss',
          tube(
            [
              [sign * x, y, z],
              [sign * (x + 0.04), y + long * 0.35, z + long * 0.5],
              [sign * (x + 0.02), y + long * 0.5, z + long],
            ],
            long * 0.09,
            detail,
          ),
          { colour: horn },
        );
    } else {
      const stem: Point[] = [
        [sign * 0.12, 0.15, 0.06],
        [sign * 0.2, 0.38, 0.22],
        [sign * 0.17, 0.52, 0.5],
        [sign * 0.24, 0.72, 0.7],
      ];
      part.add('gloss', tube(stem, 0.036, detail), { colour: horn });
      for (const [from, to] of [
        [stem[1], [sign * 0.27, 0.6, 0.14]],
        [stem[2], [sign * 0.09, 0.72, 0.42]],
      ] as [Point, Point][]) {
        const { length, ...place } = between(from, to);
        part.add('gloss', new ConeGeometry(0.034, length, pick(detail, 8, 5, 3)), {
          ...place,
          colour: horn,
        });
      }
    }
    if (frill !== undefined) {
      const spokes = 5;
      const tip = (index: number, reach = 1): Flat => {
        const angle = -1.05 + (index / (spokes - 1)) * 2.1;
        return [Math.cos(angle) * 0.46 * reach, Math.sin(angle) * 0.46 * reach];
      };
      const outline: Flat[] = [[0, 0]];
      for (let index = 0; index < spokes; index++) {
        outline.push(tip(index));
        if (index < spokes - 1) outline.push(tip(index + 0.5, 0.76));
      }
      const fan = new Part();
      fan.add('cloth', cutout(polygon(outline), 0.012, detail), { colour: frill });
      if (detail < 2)
        for (let index = 0; index < spokes; index++)
          fan.add(
            'gloss',
            tube(
              [
                [0, 0, 0.01],
                [...tip(index, 0.5), 0.02],
                [...tip(index, 1.04), 0.01],
              ],
              0.013,
              detail,
            ),
            {
              colour: back,
            },
          );
      part.join(fan, {
        at: [sign * 0.17, -0.02, 0.14],
        turn: [0, sign > 0 ? -0.75 : Math.PI + 0.75, 0],
      });
    }
    if (whiskers !== undefined) {
      part.add(
        'gloss',
        tube(
          [
            [sign * 0.12, 0, -0.66],
            [sign * 0.34, 0.1, -0.72],
            [sign * 0.5, 0.02, -0.42],
            [sign * 0.62, 0.14, -0.08],
            [sign * 0.7, 0.06, 0.2],
          ],
          0.014,
          detail,
        ),
        { colour: whiskers },
      );
    }
  }
  if (mane) {
    const blades = new Blades();
    const locks = pick(detail, 130, 60, 24);
    for (let index = 0; index < locks; index++) {
      const angle = (index / locks) * Math.PI * 2 * 7;
      const row = index / locks;
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      const base = new Vector3(sin * 0.21, cos * 0.19, 0.08 + row * 0.3);
      const long = 0.34 + 0.12 * Math.sin(index * 1.9);
      blades.add({
        base,
        tip: base.clone().add(new Vector3(sin * long * 0.62, cos * long * 0.62 + 0.03, long)),
        width: pick(detail, 0.1, 0.15, 0.26),
        facing: new Vector3(sin, cos, -0.5).normalize(),
        colour: mane[index % mane.length] as string,
      });
    }
    part.add('leaf', blades.geometry());
  }
  return part;
}
