import { SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bulb, lathe, rounded, tube } from '../kit/fairground.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, spread } from '../kit/plants.ts';
import { Vector3 } from 'three';

/** A small Christmas tree with snow on its boughs, baubles, lights, and presents round its foot. */

type Point = [number, number, number];
const TIERS = 6;
const [BASE, TOP] = [0.52, 2.35];
const reachAt = (y: number) => 0.86 * ((TOP + 0.12 - y) / (TOP - BASE)) ** 0.9;

function branches(part: Part, detail: Detail): void {
  part.add(
    'wood',
    lathe(
      [
        [0.075, 0.2],
        [0.05, 1.4],
        [0.01, TOP],
      ],
      pick(detail, 10, 7, 5),
    ),
    {
      colour: '#6b4a35',
    },
  );
  const sides = pick(detail, 26, 16, 9);
  for (let tier = 0; tier < TIERS; tier++) {
    const y = BASE + (tier / TIERS) * (TOP - BASE);
    const reach = reachAt(y);
    const rise = (TOP - BASE) / TIERS + reach * 0.42;
    part.add(
      'leaf',
      lathe(
        [
          [0.02, 0.05],
          [reach * 0.9, 0],
          [reach * 0.55, rise * 0.42],
          [0.02, rise],
        ],
        sides,
      ),
      { at: [0, y, 0], colour: tier % 2 ? '#2f6b41' : '#285f3a' },
    );
    if (detail === 2) continue;
    // Needles that stick out all round, with snow on top of them.
    const [needles, snow] = [new Blades(), new Blades()];
    const count = Math.round(pick(detail, 58, 22, 0) * (0.35 + reach));
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * Math.PI * 2 + tier;
      const from = spread(0.45, 0.9) * reach;
      const way = new Vector3(Math.sin(angle), 0, Math.cos(angle));
      const at = way.clone().multiplyScalar(from);
      at.y = y + (1 - from / reach) * rise * 0.85;
      const tip = way.clone().multiplyScalar(from + spread(0.16, 0.26) * (0.5 + reach));
      tip.y = at.y - spread(0.03, 0.12);
      const facing = way.clone().multiplyScalar(0.5).setY(1).normalize();
      const isSnowy = index % 3 === 0;
      (isSnowy ? snow : needles).add({
        base: at.setY(at.y + (isSnowy ? 0.02 : 0)),
        tip: tip.setY(tip.y + (isSnowy ? 0.02 : 0)),
        width: pick(detail, 0.085, 0.16, 0),
        facing,
        colour: isSnowy ? '#f4f8fb' : index % 2 ? '#3f8450' : '#336f45',
        lift: 0.02,
        blunt: isSnowy ? 0.5 : 0,
      });
    }
    part.add('leaf', needles.geometry());
    part.add('matte', snow.geometry());
  }
}

function trimmings(part: Part, detail: Detail): void {
  const colours = ['#d2352b', PAINT.gold, '#2f73c4', '#f6ecd6'];
  const count = pick(detail, 26, 18, 8);
  for (let index = 0; index < count; index++) {
    const share = (index + 0.5) / count;
    const y = BASE + 0.02 + share * (TOP - BASE - 0.25);
    const angle = index * 2.4;
    const out = reachAt(y) * 0.9 + 0.03;
    const at: Point = [Math.sin(angle) * out, y, Math.cos(angle) * out];
    if (index % 2) {
      part.add('gold', new SphereGeometry(0.052, pick(detail, 12, 7, 5), pick(detail, 9, 5, 4)), {
        at,
        colour: colours[(index >> 1) % colours.length] as string,
      });
    } else bulb(part, at, 0.034, detail);
  }
  // A string of beads winds from the top to the bottom.
  if (detail < 2) {
    part.add(
      'gold',
      tube(
        Array.from({ length: 34 }, (_, index): Point => {
          const share = index / 33;
          const y = BASE + 0.1 + share * (TOP - BASE - 0.25);
          const angle = share * Math.PI * 7;
          const out = reachAt(y) * 0.86 + 0.02;
          return [Math.sin(angle) * out, y, Math.cos(angle) * out];
        }),
        0.013,
        2,
      ),
      { colour: PAINT.gold },
    );
  }
  const star = Array.from({ length: 10 }, (_, index): Point => {
    const angle = (index / 10) * Math.PI * 2;
    const out = index % 2 ? 0.075 : 0.18;
    return [Math.sin(angle) * out, Math.cos(angle) * out, 0];
  }).map(([x, y]) => [x, y] as const);
  part.add('glow', cutout(polygon(star), 0.05, detail), {
    at: [0, TOP + 0.2, -0.025],
    colour: '#ffd25a',
  });
}

function presents(part: Part, detail: Detail): void {
  const present = (at: Point, size: Point, turn: number, paper: string, ribbon: string) => {
    const box = new Part();
    const [w, h, d] = size;
    box.add('gloss', rounded(size, 0.015, detail), { at: [0, h / 2, 0], colour: paper });
    box.box('cloth', [w + 0.008, h + 0.008, 0.05], { at: [0, h / 2, 0], colour: ribbon });
    box.box('cloth', [0.05, h + 0.01, d + 0.008], { at: [0, h / 2, 0], colour: ribbon });
    if (detail < 2) {
      for (const side of [-1, 1]) {
        box.add('cloth', new TorusGeometry(0.055, 0.017, 5, 12), {
          at: [side * 0.05, h + 0.035, 0],
          turn: [0, 0.3 * side, side * 0.6],
          size: [1, 0.6, 1],
          colour: ribbon,
        });
      }
    }
    part.join(box, { at, turn: [0, turn, 0] });
  };
  present([0.5, 0.03, 0.42], [0.36, 0.28, 0.32], 0.4, '#d2352b', '#f2dfa4');
  present([-0.46, 0.03, 0.5], [0.3, 0.2, 0.42], -0.5, '#2f73c4', '#f4f8fb');
  present([0.05, 0.03, 0.68], [0.24, 0.34, 0.24], 0.1, '#2f8f55', '#d2352b');
}

function tree(detail: Detail): Part {
  const part = new Part();
  // A tub, standing in a little drift of snow.
  part.add(
    'matte',
    lathe(
      [
        [0.98, 0],
        [0.86, 0.045],
        [0.5, 0.075],
        [0, 0.085],
      ],
      pick(detail, 26, 16, 9),
    ),
    {
      colour: '#f1f6fa',
    },
  );
  part.add(
    'wood',
    lathe(
      [
        [0.2, 0.04],
        [0.26, 0.42],
        [0.225, 0.42],
        [0.2, 0.36],
        [0, 0.36],
      ],
      pick(detail, 18, 10, 7),
    ),
    { colour: '#8a4a2c' },
  );
  if (detail < 2) {
    part.add('gold', new TorusGeometry(0.248, 0.014, 5, 20), {
      at: [0, 0.33, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  }
  branches(part, detail);
  trimmings(part, detail);
  presents(part, detail);
  return part;
}

export default {
  build: (detail) => ({ static: tree(detail) }),
  shading: 0.4,
} satisfies ModelSource;
