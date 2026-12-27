import type { Ground } from '../../simulation/building/ground.ts';
import { TILE, tileMiddle, tileOf } from '../../simulation/grid.ts';
import { outsideOf, rough, shade } from './shed-outside.ts';
import type { ShedLook } from './shed-outside.ts';
import { baysOf } from './shed-walls.ts';
import type { Run, Stuff } from './shed-walls.ts';

/** What shines in the dark inside the building over an indoor Coaster. */

/** The inside face of a wall, measured from its outside one. */
const FACE = -0.24;
/** Nothing on a wall may reach further in than this, because the train comes close to it. */
const REACH = 0.5;

const light = ({ lights }: ShedLook, index: number) => lights[index % lights.length] as string;

export function inside(run: Run, look: ShedLook, stuff: Stuff): void {
  const { at: place, out, bottom, top } = run;
  const at = (along: number, y: number, into: number) => place(along, y, FACE - into);
  const { glows, globes, sparks, spikes, bulbs, trims, walls, ice, balls } = stuff;
  const low = run.isHigh ? bottom : run.ground;
  const tall = top - low;
  const start = place(0, 0);
  const seed = Math.round(start.x * 1.7 + start.z * 0.9 + 400);
  baysOf(run, TILE).forEach(({ middle, wide }, bay) => {
    const count = seed + bay;
    const [left, right] = [middle - wide / 2, middle + wide / 2];
    switch (look.inside) {
      case 'stars':
        for (let star = 0; star < tall * 1.1; star++) {
          const along = left + rough(count, star) * wide;
          const y = low + 0.6 + rough(star, count) * (tall - 1);
          const size = 0.05 + rough(count + 5, star) ** 3 * 0.2;
          sparks.bar(
            at(along, y - size / 2, 0.05),
            at(along, y + size / 2, 0.05),
            size,
            size,
            light(look, star),
            out,
          );
        }
        // Now and then a whole world, with a shadow across it.
        if (count % 5 === 0 && tall > 5) {
          const size = 1.2 + rough(count, 1) * 1.8;
          const y = low + tall * (0.35 + rough(count, 2) * 0.4);
          const colour = light(look, count + 2);
          const disc = (side: number, up: number, share: number, into: number, paint: string) =>
            globes.bar(
              at(middle + (side - share / 2) * size, y + up * size, into),
              at(middle + (side + share / 2) * size, y + up * size, into),
              size * share,
              REACH,
              paint,
              out,
            );
          disc(0, 0, 1, 0.12, shade(colour, 0.5));
          disc(0.08, 0.06, 0.8, 0.17, colour);
        }
        break;
      case 'neon':
        // Bands of light run on from one panel to the next, stepping up and down like a maze.
        for (let band = 0; band * 2.6 + 1.6 < tall; band++) {
          const y = (step: number) =>
            low + 0.9 + band * 2.6 + Math.round(rough(step, band) * 3) * 0.6;
          const colour = light(look, band + seed);
          glows.bar(at(left, y(count), 0.06), at(right, y(count), 0.06), 0.12, 0.1, colour, out);
          const [a, b] = [y(count), y(count + 1)];
          glows.bar(
            at(right, Math.min(a, b) - 0.06, 0.06),
            at(right, Math.max(a, b) + 0.06, 0.06),
            0.12,
            0.1,
            colour,
            out,
          );
          if (rough(count, band + 9) > 0.6) {
            glows.bar(
              at(middle, y(count) + 0.7, 0.06),
              at(middle, y(count) + 1.15, 0.06),
              0.45,
              0.08,
              light(look, band + bay + 1),
              out,
            );
          }
        }
        break;
      case 'lanterns':
        if (outsideOf(look) === 'terminus') {
          // The wall of an old platform: pale tiles, a stripe, posters, and lamps along the top.
          if (!run.isHigh && tall > 4) {
            walls.bar(
              at(left, low + 1.9, 0.05),
              at(right, low + 1.9, 0.05),
              3,
              0.1,
              shade(look.trim, 0.9),
              out,
            );
            for (const y of [0.55, 3.25]) {
              trims.bar(
                at(left, low + y, 0.08),
                at(right, low + y, 0.08),
                0.3,
                0.12,
                light(look, 1),
                out,
              );
            }
            for (let joint = 0; joint < 4; joint++) {
              trims.bar(
                at(left + (joint * wide) / 4, low + 0.7, 0.1),
                at(left + (joint * wide) / 4, low + 3.1, 0.1),
                0.03,
                0.02,
                shade(look.trim, 0.55),
                out,
              );
            }
            if (count % 3 === 0) {
              trims.bar(
                at(middle, low + 1, 0.14),
                at(middle, low + 2.9, 0.14),
                1.5,
                0.08,
                shade(look.roof, 0.7),
                out,
              );
              glows.bar(
                at(middle, low + 1.12, 0.2),
                at(middle, low + 2.78, 0.2),
                1.28,
                0.04,
                shade(light(look, count), 0.4),
                out,
              );
              glows.bar(
                at(middle, low + 1.5, 0.23),
                at(middle, low + 2.3, 0.23),
                0.5,
                0.04,
                light(look, count + 1),
                out,
              );
            }
          }
          for (let y = low + 4; y < top - 0.8; y += 4) {
            trims.bar(at(middle, y + 0.3, 0), at(middle, y + 0.3, 0.42), 0.07, 0.07, '#22262a');
            globes.bar(
              at(middle, y - 0.18, 0.36),
              at(middle, y + 0.18, 0.36),
              0.36,
              0.36,
              light(look, count),
            );
          }
          break;
        }
        // Torches on iron brackets, between half pillars.
        if (!run.isHigh)
          trims.bar(at(left, low, 0.1), at(left, top, 0.1), 0.6, 0.3, look.trim, out);
        for (let y = low + 2.2; y < top - 1; y += 3.6) {
          trims.bar(at(middle, y - 0.5, 0.05), at(middle, y, 0.32), 0.12, 0.12, '#2a2119');
          trims.bar(at(middle, y - 0.04, 0.32), at(middle, y + 0.06, 0.32), 0.34, 0.34, '#2a2119');
          bulbs.bar(at(middle, y, 0.32), at(middle, y + 0.3, 0.32), 0.26, 0.26, light(look, 0));
          spikes.bar(
            at(middle, y + 0.12, 0.32),
            at(middle, y + 0.75, 0.32),
            0.24,
            0.24,
            light(look, 1),
          );
        }
        break;
      case 'ice':
        for (let shard = 0; shard < 4; shard++) {
          const along = left + rough(count, shard) * wide;
          const hang = 0.8 + rough(shard, count) ** 2 * 3;
          const lit = shard % 2 === 0 ? spikes : ice;
          lit.bar(at(along, top, 0.25), at(along, top - hang, 0.2), 0.42, 0.42, light(look, shard));
          if (run.isHigh) continue;
          const grown = 0.6 + rough(shard + 8, count) ** 2 * 2.6;
          const foot = right - rough(shard, count + 3) * wide;
          (shard % 2 ? spikes : ice).bar(
            at(foot, low - 0.2, 0.2),
            at(foot + (shard - 1.5) * 0.16 * grown, low + grown, 0.28),
            0.34 + grown * 0.12,
            0.34 + grown * 0.12,
            light(look, shard + 1),
          );
        }
        if (!run.isHigh) {
          balls.bar(at(left, low, 0.1), at(right, low, 0.1), 0.9, 0.8, look.roof);
        }
        break;
    }
  });
}

/** A smooth floor wherever the ground is flat. Grass does not grow in the dark. */
export function underfoot(
  key: number,
  look: ShedLook,
  ground: Ground,
  { walls, glows }: Stuff,
): void {
  const { x, z } = tileMiddle(tileOf(key));
  const half = TILE / 2;
  const { middle, edges } = ground.shape(key);
  if (edges.some((edge) => edge.some((height) => height !== middle))) return;
  const y = middle + 0.02;
  const colour = look.inside === 'ice' ? look.roof : shade(look.roof, 0.8);
  walls.bar({ x, y, z: z - half }, { x, y, z: z + half }, TILE, 0.04, colour);
  if (look.inside !== 'neon') return;
  // A grid of light on the floor.
  const line = shade(light(look, 1), 0.55);
  glows.bar(
    { x: x - half, y: y + 0.03, z: z - half },
    { x: x - half, y: y + 0.03, z: z + half },
    0.06,
    0.03,
    line,
  );
  glows.bar(
    { x: x - half, y: y + 0.03, z: z - half },
    { x: x + half, y: y + 0.03, z: z - half },
    0.06,
    0.03,
    line,
  );
}

/** One square of ceiling, and what hangs from it. */
export function overhead(key: number, top: number, look: ShedLook, stuff: Stuff): void {
  const { x, z } = tileMiddle(tileOf(key));
  const half = TILE / 2;
  const { sparks, glows, spikes, ice, trims } = stuff;
  // Light comes up from the ground in green, so a ceiling has a dim light of its own instead.
  const colour = look.inside === 'ice' ? shade(look.walls, 0.5) : shade(look.roof, 0.3);
  glows.bar(
    { x, y: top + 0.06, z: z - half },
    { x, y: top + 0.06, z: z + half },
    TILE,
    0.12,
    colour,
  );
  const spot = (index: number) => ({
    x: x + (rough(key, index) - 0.5) * TILE * 0.9,
    z: z + (rough(index, key) - 0.5) * TILE * 0.9,
  });
  switch (look.inside) {
    case 'stars':
      for (let star = 0; star < 7; star++) {
        const size = 0.06 + rough(key + 3, star) ** 3 * 0.2;
        const place = spot(star);
        sparks.bar(
          { ...place, y: top - 0.06 },
          { ...place, y: top - 0.06 - size },
          size,
          size,
          light(look, star),
        );
      }
      break;
    case 'neon': {
      const place = spot(0);
      const y = top - 0.08;
      if (key % 2)
        glows.bar(
          { x: x - half, y, z: place.z },
          { x: x + half, y, z: place.z },
          0.1,
          0.08,
          light(look, key),
        );
      else
        glows.bar(
          { x: place.x, y, z: z - half },
          { x: place.x, y, z: z + half },
          0.1,
          0.08,
          light(look, key),
        );
      break;
    }
    case 'lanterns':
      // Beams that hold up the roof.
      trims.bar(
        { x: x - half, y: top - 0.14, z },
        { x: x + half, y: top - 0.14, z },
        0.3,
        0.28,
        shade(look.trim, 0.5),
      );
      break;
    case 'ice':
      for (let shard = 0; shard < 2; shard++) {
        const long = 0.35 + rough(key + 2, shard) ** 2 * 1.15;
        (shard === 0 && key % 3 === 0 ? spikes : ice).bar(
          { ...spot(shard), y: top },
          { ...spot(shard), y: top - long },
          0.2 + long * 0.2,
          0.2 + long * 0.2,
          light(look, key + shard),
        );
      }
      break;
  }
}
