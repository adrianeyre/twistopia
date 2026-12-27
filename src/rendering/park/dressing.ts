import { isWet, landLevelOf } from '../../simulation/building/land.ts';
import { Occupancy } from '../../simulation/building/occupancy.ts';
import { owns } from '../../simulation/building/plots.ts';
import type { Built } from '../../simulation/building/occupancy.ts';
import {
  DIRECTIONS,
  GATE,
  LEVEL_HEIGHT,
  PARK_EDGE,
  TILE,
  beside,
  tileKey,
  tileMiddle,
  tileOf,
} from '../../simulation/grid.ts';
import type { SeasonalEvent } from '../../simulation/seasons.ts';
import type { Vector } from '../../simulation/vector.ts';

/**
 * Where the decorations of a seasonal event go. They stand beside the paths, on ground that nobody
 * has built on, and the same park is always decorated the same way.
 */

export interface Ornament {
  readonly key: string;
  readonly model: string;
  readonly position: Vector;
  /** Radians. Its front, the side facing +Z in the model, turns this way. */
  readonly turn: number;
  readonly size: number;
}

/** A string of lights between two posts. */
export interface Garland {
  readonly from: Vector;
  readonly to: Vector;
}

export interface Dressing {
  readonly ornaments: readonly Ornament[];
  readonly garlands: readonly Garland[];
}

const MODELS: Readonly<Record<SeasonalEvent, string>> = {
  halloween: 'season-pumpkins',
  christmas: 'season-tree',
};
/** One place in this many has an ornament. */
const EVERY: Readonly<Record<SeasonalEvent, number>> = { halloween: 4, christmas: 6 };
/** More than this would be slow to draw, and hard to see past. */
const MOST = { ornaments: 90, garlands: 160 } as const;
/** Lights hang along this many tiles in a row, and then there is a gap as long. */
const RUN = 3;
/** Metres from the edge of the path to an ornament, and to the posts of a garland. */
const BACK = { ornament: 1.15, garland: 0.28 } as const;

/** The same rough number for the same tile every time, from 0 to 1. */
const rough = (key: number, salt: number): number => {
  const value = Math.sin(key * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

export function dressingOf(event: SeasonalEvent, built: Built): Dressing {
  const { paths, land = {}, plots } = built;
  const occupancy = new Occupancy(built);
  const ornaments: Ornament[] = [];
  const garlands: Garland[] = [];
  const model = MODELS[event];
  for (const [name, { kind, level }] of Object.entries(paths)) {
    const key = Number(name);
    // Bridges and tunnels have no ground beside them, and queue lines have rails.
    if (kind !== 'path' || level !== landLevelOf(land, key)) continue;
    const tile = tileOf(key);
    const middle = tileMiddle(tile);
    DIRECTIONS.forEach((side, direction) => {
      const next = beside(tile, direction);
      const other = tileKey(next);
      if (!owns(plots, next) || paths[other] || isWet(land, other)) return;
      if (occupancy.on(other).length > 0 || landLevelOf(land, other) !== level) return;
      const y = level * LEVEL_HEIGHT;
      const at = (along: number, out: number): Vector => ({
        x: middle.x + side.x * (TILE / 2 + out) + side.z * along,
        y,
        z: middle.z + side.z * (TILE / 2 + out) + side.x * along,
      });
      const along = side.x === 0 ? tile.x : tile.z;
      if (Math.floor(along / RUN) % 2 === 0) {
        if (garlands.length < MOST.garlands) {
          const half = TILE / 2;
          garlands.push({ from: at(-half, BACK.garland), to: at(half, BACK.garland) });
        }
      } else if (rough(key, direction) < 1 / EVERY[event] && ornaments.length < MOST.ornaments) {
        ornaments.push({
          key: `season ${key} ${direction}`,
          model,
          position: at((rough(key, 9) - 0.5) * 0.8, BACK.ornament),
          // It faces the people on the path.
          turn: Math.atan2(-side.x, -side.z) + (rough(key, 5) - 0.5) * 0.5,
          size: 0.9 + rough(key, 7) * 0.3,
        });
      }
    });
  }
  // A pair outside the gate welcomes everybody, in every park.
  const gate = tileMiddle(GATE);
  for (const side of [-1, 1]) {
    ornaments.push({
      key: `season gate ${side}`,
      model,
      position: { x: gate.x + side * 6.4, y: 0, z: PARK_EDGE + 2.2 },
      turn: 0,
      size: 1.7,
    });
  }
  return { ornaments, garlands };
}
