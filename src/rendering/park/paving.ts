import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import type { Paving } from '../../simulation/content/schema.ts';
import { addLampLight } from '../night.ts';

/** Draws the tops of paths from a few settings, so that a new theme needs no code. */

const SIZE = 256;
type Chance = () => number;

/** Stones that shine a little when they are wet, and that lamps light up. */
export function stonework(look: Paving): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ map: pictureOf(look), roughness: 0.92 });
  material.onBeforeCompile = (shader) => {
    addLampLight(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.34, uWet);
      diffuseColor.rgb *= 1.0 - uWet * 0.3;
      // Swept, with a dusting of snow left behind.
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.87, 0.93), uSnow * 0.3);`,
    );
  };
  material.customProgramCacheKey = () => 'twistopia-stone';
  return material;
}

/** One picture, drawn once on a canvas, whose edges join up with each other. */
function pictureOf(look: Paving): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (context) {
    let seed = 7;
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    context.fillStyle = look.gaps;
    context.fillRect(0, 0, SIZE, SIZE);
    DRAW[look.style](context, look, chance);
    for (let speck = 0; speck < 2600; speck++) {
      context.fillStyle = chance() < 0.5 ? 'rgb(255 255 255 / 9%)' : 'rgb(40 30 10 / 9%)';
      context.fillRect(chance() * SIZE, chance() * SIZE, 2, 2);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

const pick = (tones: readonly string[], chance: Chance) =>
  tones[Math.floor(chance() * tones.length)] as string;

const DRAW: Readonly<
  Record<Paving['style'], (context: CanvasRenderingContext2D, look: Paving, chance: Chance) => void>
> = {
  bricks: (context, { rows, tones }, chance) => {
    const [wide, high] = [64, SIZE / rows];
    for (let row = 0; row < rows; row++) {
      for (let column = -1; column < 5; column++) {
        context.fillStyle = pick(tones, chance);
        const x = column * wide + (row % 2) * (wide / 2);
        context.beginPath();
        context.roundRect(x + 1.5, row * high + 1.5, wide - 3, high - 3, 5);
        context.fill();
        // The stone that is cut by the right edge carries on at the left, so tiles join.
        if (x + wide > SIZE) {
          context.beginPath();
          context.roundRect(x - SIZE + 1.5, row * high + 1.5, wide - 3, high - 3, 5);
          context.fill();
        }
      }
    }
  },

  planks: (context, { rows, tones, gaps }, chance) => {
    const high = SIZE / rows;
    for (let row = 0; row < rows; row++) {
      const top = row * high;
      const tone = pick(tones, chance);
      context.fillStyle = tone;
      context.fillRect(0, top + 1.2, SIZE, high - 2.4);
      // Grain runs the whole way across, so that it meets itself at the edge.
      for (let line = 0; line < 5; line++) {
        const y = top + 3 + chance() * (high - 6);
        const swing = 0.6 + chance() * 1.4;
        const phase = chance() * Math.PI * 2;
        context.strokeStyle = chance() < 0.6 ? 'rgb(30 16 4 / 16%)' : 'rgb(255 240 210 / 14%)';
        context.lineWidth = 0.8 + chance();
        context.beginPath();
        for (let x = 0; x <= SIZE; x += 8) {
          context.lineTo(x, y + Math.sin((x / SIZE) * Math.PI * 4 + phase) * swing);
        }
        context.stroke();
      }
      // Each plank ends somewhere different, with a nail either side of the join.
      const end = 16 + ((row * 97) % (SIZE - 32));
      context.fillStyle = gaps;
      context.fillRect(end, top + 1.2, 2, high - 2.4);
      context.fillStyle = 'rgb(20 14 10 / 70%)';
      for (const x of [end - 7, end + 9]) {
        for (const share of high > 24 ? [0.28, 0.72] : [0.5]) {
          context.beginPath();
          context.arc(x, top + high * share, 1.5, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  },

  flagstones: (context, { rows, tones, gaps }, chance) => {
    // Each stone is everything that is nearer to its own middle than to any other.
    const stones = Array.from({ length: rows * rows }, (_, index) => ({
      x: ((index % rows) + 0.5 + (chance() - 0.5) * 0.72) / rows,
      y: (Math.floor(index / rows) + 0.5 + (chance() - 0.5) * 0.72) / rows,
      tone: rgb(pick(tones, chance)),
    }));
    const between = rgb(gaps);
    const image = context.createImageData(SIZE, SIZE);
    const gap = 0.055 / rows;
    // Measured the short way round, so stones carry on over the edges of the picture.
    const apart = (a: number, b: number) => Math.abs(((a - b + 1.5) % 1) - 0.5);
    for (let pixel = 0; pixel < SIZE * SIZE; pixel++) {
      const [x, y] = [(pixel % SIZE) / SIZE, Math.floor(pixel / SIZE) / SIZE];
      let [nearest, next] = [Infinity, Infinity];
      let tone = between;
      for (const stone of stones) {
        const distance = Math.hypot(apart(x, stone.x), apart(y, stone.y));
        if (distance < nearest) {
          next = nearest;
          nearest = distance;
          tone = stone.tone;
        } else if (distance < next) next = distance;
      }
      const inside = (next - nearest) / 2 - gap;
      // The rim of each stone is worn, so it is a little darker than the top.
      const shade = Math.min(1, 0.8 + (inside * rows) / 0.3);
      for (let part = 0; part < 3; part++) {
        image.data[pixel * 4 + part] =
          inside > 0 ? (tone[part] as number) * shade : (between[part] as number);
      }
      image.data[pixel * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  },

  cobbles: (context, { rows, tones }, chance) => {
    // Every other row is moved by half a stone, so an even number of rows joins up with itself.
    const across = SIZE / Math.round(rows * 0.85);
    const high = SIZE / rows;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < SIZE / across - 0.5; column++) {
        const x = (column + (row % 2) / 2 + 0.5 + (chance() - 0.5) * 0.14) * across;
        const y = (row + 0.5 + (chance() - 0.5) * 0.12) * high;
        const [wide, tall] = [0.46 + chance() * 0.06, 0.48 + chance() * 0.07];
        const lean = (chance() - 0.5) * 0.3;
        const tone = pick(tones, chance);
        overEdges(x, y, across, (left, top) => {
          const oval = (move: number, size: number) => {
            context.beginPath();
            const [rx, ry] = [across * wide * size, high * tall * size];
            context.ellipse(left - move, top - move, rx, ry, lean, 0, Math.PI * 2);
            context.fill();
          };
          // A dark rim, the stone itself, and a worn top that catches the light.
          context.fillStyle = tone;
          oval(0, 1);
          context.fillStyle = 'rgb(20 16 10 / 26%)';
          oval(0, 1);
          context.fillStyle = tone;
          oval(high * 0.025, 0.86);
          context.fillStyle = 'rgb(255 250 235 / 13%)';
          oval(high * 0.07, 0.52);
        });
      }
    }
  },

  plates: (context, { rows, tones, gaps }, chance) => {
    const size = SIZE / rows;
    for (let index = 0; index < rows * rows; index++) {
      const [x, y] = [(index % rows) * size, Math.floor(index / rows) * size];
      const plate = (inset: number, fill: string) => {
        context.fillStyle = fill;
        context.beginPath();
        context.roundRect(x + inset, y + inset, size - inset * 2, size - inset * 2, size * 0.08);
        context.fill();
      };
      // The edges slope, so that two of them are light and two are dark.
      plate(1.5, pick(tones, chance));
      context.save();
      context.clip();
      context.fillStyle = 'rgb(255 255 255 / 30%)';
      context.fillRect(x, y, size, 4);
      context.fillRect(x, y, 4, size);
      context.fillStyle = 'rgb(0 0 0 / 28%)';
      context.fillRect(x, y + size - 4, size, 4);
      context.fillRect(x + size - 4, y, 4, size);
      context.restore();
      // Short bars that stop shoes from slipping, turned the other way on every other plate.
      const turned = (index + Math.floor(index / rows)) % 2 === 1;
      context.fillStyle = 'rgb(255 255 255 / 11%)';
      for (let line = 0; line < 4; line++) {
        const [from, step] = [size * 0.24, size * (0.27 + line * 0.145)];
        const [left, top] = turned ? [step, from] : [from, step];
        const [wide, tall] = turned ? [size * 0.045, size * 0.52] : [size * 0.52, size * 0.045];
        context.beginPath();
        context.roundRect(x + left, y + top, wide, tall, size * 0.02);
        context.fill();
      }
      for (const [across, down] of CORNERS) {
        const [left, top] = [x + size * across, y + size * down];
        for (const [move, fill] of [
          [0.7, gaps],
          [-0.5, 'rgb(255 255 255 / 45%)'],
        ] as const) {
          context.fillStyle = fill;
          context.beginPath();
          context.arc(left + move, top + move, size * 0.03, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  },

  tiles: (context, { rows, tones }, chance) => {
    // Colours take turns, so a number of rows that the colours divide joins up with itself.
    const size = SIZE / rows;
    for (let index = 0; index < rows * rows; index++) {
      const [column, row] = [index % rows, Math.floor(index / rows)];
      const [x, y] = [column * size, row * size];
      context.fillStyle = tones[(column + row) % tones.length] as string;
      context.beginPath();
      context.roundRect(x + 1.5, y + 1.5, size - 3, size - 3, size * 0.09);
      context.fill();
      context.save();
      context.clip();
      // No two are fired quite alike, and the glaze catches the light in one corner.
      context.fillStyle = `rgb(0 0 0 / ${Math.round(chance() * 9)}%)`;
      context.fillRect(x, y, size, size);
      context.fillStyle = 'rgb(255 255 255 / 20%)';
      context.fillRect(x, y, size, size * 0.07);
      context.beginPath();
      context.ellipse(x + size * 0.3, y + size * 0.28, size * 0.16, size * 0.07, -0.7, 0, 7);
      context.fill();
      context.fillStyle = 'rgb(0 0 0 / 16%)';
      context.fillRect(x, y + size * 0.93, size, size * 0.07);
      context.restore();
    }
  },

  sand: (context, { rows, tones, gaps }, chance) => {
    context.fillStyle = tones[0] as string;
    context.fillRect(0, 0, SIZE, SIZE);
    const patch = (reach: number, draw: (x: number, y: number) => void) =>
      overEdges(chance() * SIZE, chance() * SIZE, reach, draw);
    for (let count = 0; count < 26; count++) {
      const [size, lean] = [22 + chance() * 34, chance() * Math.PI];
      const tone = pick(tones, chance);
      patch(size, (x, y) => {
        const soft = context.createRadialGradient(x, y, 0, x, y, size);
        soft.addColorStop(0, `${tone}b0`);
        soft.addColorStop(1, `${tone}00`);
        context.fillStyle = soft;
        context.beginPath();
        context.ellipse(x, y, size, size * 0.6, lean, 0, Math.PI * 2);
        context.fill();
      });
    }
    // Ripples left by the wind, or by wheels. Whole waves, so that they meet at the edges.
    const high = SIZE / rows;
    for (let row = 0; row < rows; row++) {
      const phase = chance() * Math.PI * 2;
      for (const [move, colour] of [
        [0, gaps],
        [2.5, '#ffffff'],
      ] as const) {
        context.strokeStyle = `${colour}38`;
        context.lineWidth = 2.6;
        context.beginPath();
        for (let x = -8; x <= SIZE + 8; x += 8) {
          const wave = Math.sin((x / SIZE) * Math.PI * 4 + phase) * high * 0.16;
          context.lineTo(x, (row + 0.5) * high + wave + move);
        }
        context.stroke();
      }
    }
    for (let count = 0; count < 44; count++) {
      const [size, tone] = [1.4 + chance() * 3.4, pick(tones, chance)];
      patch(8, (x, y) => {
        for (const [move, fill] of [
          [0.9, `${gaps}90`],
          [0, tone],
          [-size * 0.25, '#ffffff40'],
        ] as const) {
          context.fillStyle = fill;
          context.beginPath();
          context.ellipse(x + move, y + move, size, size * 0.75, 0.4, 0, Math.PI * 2);
          context.fill();
        }
      });
    }
  },
};

/** Where the rivets of a plate are. */
const CORNERS = [0.13, 0.87].flatMap((x) => [0.13, 0.87].map((y) => [x, y] as const));

/** Draws something again on the far side of the picture, if it hangs over an edge. */
function overEdges(x: number, y: number, reach: number, draw: (x: number, y: number) => void) {
  for (const left of [x - SIZE, x, x + SIZE])
    for (const top of [y - SIZE, y, y + SIZE])
      if (left > -reach && left < SIZE + reach && top > -reach && top < SIZE + reach)
        draw(left, top);
}

const rgb = (hex: string): readonly number[] =>
  [1, 3, 5].map((from) => Number.parseInt(hex.slice(from, from + 2), 16));
