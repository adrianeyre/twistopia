import { PARK_TILES, TILE, WORLD, isInPark, tileMiddle } from '../grid.ts';
import type { Tile } from '../grid.ts';

/**
 * The land that the park owns. The world is divided into square plots, and a new park has the four
 * round its gate. The Player buys the others one at a time, each next to land that is owned.
 */

/** The width of a plot, in tiles. */
export const PLOT_TILES = 32;
/** How many plots there are from one side of the world to the other. */
export const PLOTS_ACROSS = WORLD.tiles / PLOT_TILES;

/** The numbers of the plots that the park owns, in order. A change makes a new list. */
export type Plots = readonly number[];

/** Where a plot is, counted in plots from the north-west corner of the world. */
export const plotPlace = (plot: number) => ({
  column: plot % PLOTS_ACROSS,
  row: Math.floor(plot / PLOTS_ACROSS),
});
/** The tile at the north-west corner of a plot. */
export function plotCorner(plot: number): Tile {
  const { column, row } = plotPlace(plot);
  return { x: WORLD.x + column * PLOT_TILES, z: WORLD.z + row * PLOT_TILES };
}

const plotAt = ({ x, z }: Tile): number =>
  Math.floor((z - WORLD.z) / PLOT_TILES) * PLOTS_ACROSS + Math.floor((x - WORLD.x) / PLOT_TILES);

export const ALL_PLOTS: Plots = Array.from({ length: PLOTS_ACROSS ** 2 }, (_, plot) => plot);

/** What every park starts with. */
export const HOME_PLOTS: Plots = ALL_PLOTS.filter((plot) => {
  const { x, z } = plotCorner(plot);
  return x >= 0 && z >= 0 && x < PARK_TILES && z < PARK_TILES;
});

/** True for a tile on land that the park owns. */
export const owns = (plots: Plots, tile: Tile): boolean =>
  isInPark(tile) && plots.includes(plotAt(tile));

const touches = (a: number, b: number): boolean => {
  const [from, to] = [plotPlace(a), plotPlace(b)];
  return Math.abs(from.column - to.column) + Math.abs(from.row - to.row) === 1;
};

/** The first plot costs this many pennies, and each one after it costs a step more. */
export const PLOT_PRICE = { first: 800_000, step: 300_000 } as const;
export const plotPrice = (plots: Plots): number =>
  PLOT_PRICE.first + (plots.length - HOME_PLOTS.length) * PLOT_PRICE.step;

/** Says why a plot cannot be bought, money aside, or undefined if it can. */
export function plotProblem(plots: Plots, plot: number): string | undefined {
  if (!ALL_PLOTS.includes(plot)) return 'There is no such land.';
  if (plots.includes(plot)) return 'This land is yours already.';
  return plots.some((owned) => touches(owned, plot))
    ? undefined
    : 'You can only buy land next to your own. Buy what is in between first.';
}

export const withPlot = (plots: Plots, plot: number): Plots =>
  [...plots, plot].sort((a, b) => a - b);

/** The direction of a plot from the middle of the first four, in words. */
export function plotName(plot: number): string {
  const { column, row } = plotPlace(plot);
  const across = ['Far west', 'West', 'East', 'Far east'][column] as string;
  const down = ['far north', 'north', 'middle', 'south'][row] as string;
  return `${across}, ${down}`;
}

/** A rectangle on the ground, in metres. */
export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export function plotBounds(plot: number): Bounds {
  const { x, z } = tileMiddle(plotCorner(plot));
  const [minX, minZ] = [x - TILE / 2, z - TILE / 2];
  const metres = PLOT_TILES * TILE;
  return { minX, maxX: minX + metres, minZ, maxZ: minZ + metres };
}

/** The smallest rectangle that holds all of the park. Parts of it may belong to nobody. */
export function parkBounds(plots: Plots): Bounds {
  const all = plots.map(plotBounds);
  return {
    minX: Math.min(...all.map(({ minX }) => minX)),
    maxX: Math.max(...all.map(({ maxX }) => maxX)),
    minZ: Math.min(...all.map(({ minZ }) => minZ)),
    maxZ: Math.max(...all.map(({ maxZ }) => maxZ)),
  };
}
export const HOME_BOUNDS: Bounds = parkBounds(HOME_PLOTS);
