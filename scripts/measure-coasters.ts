import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import type { PlacedCoaster } from '../src/simulation/building/objects.ts';

type Objects = typeof import('../src/simulation/building/objects.ts');
type OccupancyFile = typeof import('../src/simulation/building/occupancy.ts');
type PlotsFile = typeof import('../src/simulation/building/plots.ts');
type Styles = typeof import('../src/simulation/coaster/styles.ts');
type Validation = typeof import('../src/simulation/coaster/validation.ts');
type Grid = typeof import('../src/simulation/grid.ts');

/**
 * Sends a train round each Blueprint named, and prints what is wrong with its track or, if all is
 * well, the figures that its file has to state. With `--write`, it puts them in the file.
 *
 *   node scripts/measure-coasters.ts silver-comet --write
 */
const args = process.argv.slice(2);
const isWriting = args.includes('--write');

// The definitions are found by Vite, so the simulation is loaded through it.
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const load = <T>(file: string) =>
  server.ssrLoadModule(`/src/simulation/${file}`) as unknown as Promise<T>;
const { createObject, costOf, runningCostOf, trackOf } = await load<Objects>('building/objects.ts');
const { HOME_PLOTS } = await load<PlotsFile>('building/plots.ts');
const { Occupancy } = await load<OccupancyFile>('building/occupancy.ts');
const { seatsPerTrain, styleOf } = await load<Styles>('coaster/styles.ts');
const { testCoaster } = await load<Validation>('coaster/validation.ts');
const { PARK_TILES, TILE, tileMiddle } = await load<Grid>('grid.ts');

for (const id of args.filter((arg) => !arg.startsWith('--'))) {
  const place = (x: number, z: number) =>
    createObject(
      1,
      { kind: 'blueprint', definition: id },
      { x, z, level: 0, rotation: 0 },
    ) as PlacedCoaster;
  const start = tileMiddle({ x: 0, z: 0 });
  const places = trackOf(place(0, 0)).frames.map(({ position }) => position);
  const range = (axis: 'x' | 'z') => {
    const values = places.map((position) => position[axis] - start[axis]);
    return [Math.min(...values), Math.max(...values)] as const;
  };
  const middle = (axis: 'x' | 'z') => {
    const [low, high] = range(axis);
    return PARK_TILES / 2 - Math.round((low + high) / 2 / TILE);
  };
  const coaster = place(middle('x'), middle('z') - 1);
  const layout = trackOf(coaster);
  const size = (['x', 'z'] as const).map((axis) => Math.round(range(axis)[1] - range(axis)[0]));
  const heights = layout.frames.map(({ position }) => position.y);
  console.log(
    `${id}: ${Math.round(layout.length)} m long, ${size.join(' by ')} m, from ${Math.min(...heights).toFixed(1)} to ${Math.max(...heights).toFixed(1)} m high`,
  );
  const report = testCoaster(
    coaster,
    new Occupancy({ objects: [], paths: {}, land: {}, plots: HOME_PLOTS }),
  );
  if (!report.passed || !report.ratings) {
    for (const { rule, from, to, explanation } of report.problems) {
      const piece = layout.pieces.findIndex((stretch) => from <= stretch.to);
      console.log(
        `  ${rule} at ${Math.round(from)}-${Math.round(to)} m, piece ${piece}: ${explanation}`,
      );
    }
    process.exitCode = 1;
    continue;
  }
  const { excitement, intensity, nausea } = report.ratings;
  const figures = {
    capacity: seatsPerTrain(styleOf(coaster.style)),
    cost: costOf(coaster),
    runningCost: runningCostOf(coaster),
    excitement: excitement.score,
    intensity: intensity.score,
    nausea: nausea.score,
  };
  console.log(`  ${JSON.stringify(figures)}, ${report.seconds} s`);
  if (!isWriting) continue;
  const file = `src/simulation/content/blueprints/${id}.json`;
  const before = JSON.parse(readFileSync(file, 'utf8')) as object;
  writeFileSync(file, `${JSON.stringify({ ...before, ...figures }, null, 2)}\n`);
}
await server.close();
