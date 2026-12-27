import { spawn } from 'node:child_process';
import { cpus, totalmem } from 'node:os';
import { chromium } from '@playwright/test';
import type { Page } from '@playwright/test';
import { createServer } from 'vite';
import type { Measured } from '../src/rendering/measuring.ts';
import type { SavedPark } from '../src/storage/parks.ts';

/**
 * Measures the benchmark park (issue #95): the time that the simulation takes for each step, and
 * the time that each frame takes to draw, on every graphics setting. Use `--minutes 30` to watch
 * how much memory the game uses over a long visit instead.
 *
 * Nothing else should be running, because it uses the whole computer.
 */

const VISITORS = 2_000;
const VISIBLE = 500;
const STEP_BUDGET = 1000 / 60;
const FRAMES_SECONDS = 12;
const SIZE = { width: 1920, height: 1080 };
/** Not the port of the tests. Vite still runs only one preview of a project at a time. */
const PORT = 3242;
/** Measures a site that is already on the web, instead of the build on this computer. */
const LIVE = process.env['TWISTOPIA_URL'];
const SITE = LIVE ? new URL(LIVE).origin : `http://localhost:${PORT}`;
const SETTINGS = ['low', 'medium', 'high'] as const;

const argument = (name: string): number | undefined => {
  const at = process.argv.indexOf(name);
  return at < 0 ? undefined : Number(process.argv[at + 1]);
};
const minutes = argument('--minutes');
const ms = (value: number) => `${value.toFixed(2)} ms`;
const share = (sorted: readonly number[], part: number) =>
  sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))] ?? 0;

/** Builds the park, and times the simulation alone. */
async function measureSteps(): Promise<SavedPark> {
  const server = await createServer({
    configFile: false,
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  });
  try {
    const load = <T>(file: string) =>
      server.ssrLoadModule(`/src/simulation/${file}`) as unknown as Promise<T>;
    const { benchmarkPark } = await load<
      typeof import('../src/simulation/testing/benchmark-park.ts')
    >('testing/benchmark-park.ts');
    const { stepSimulation } = await load<typeof import('../src/simulation/step.ts')>('step.ts');
    const { serialise } = await load<typeof import('../src/simulation/save.ts')>('save.ts');
    const { buildingsOf } = await load<typeof import('../src/simulation/state.ts')>('state.ts');
    const state = benchmarkPark(VISITORS);
    // Long enough for the queues to fill as well.
    for (let step = 0; step < 60 * 90; step++) stepSimulation(state);
    const times: number[] = [];
    let most = 0;
    for (let step = 0; step < 60 * 60; step++) {
      const from = performance.now();
      stepSimulation(state);
      times.push(performance.now() - from);
      most = Math.max(most, state.visitors.length);
    }
    times.sort((a, b) => a - b);
    const mean = times.reduce((sum, time) => sum + time, 0) / times.length;
    const rides = buildingsOf(state).filter(({ kind }) => kind === 'ride' || kind === 'coaster');
    console.log(
      `Park: ${state.visitors.length} Visitors (never more than ${most}), ${rides.length} Rides.`,
    );
    console.log(
      `Simulation step: ${ms(mean)} on average, ${ms(share(times, 0.95))} for the slowest 5%, ` +
        `${ms(times.at(-1) ?? 0)} at worst. There is room for ${ms(STEP_BUDGET)} at normal speed.`,
    );
    if (state.visitors.length < VISITORS * 0.95) process.exitCode = 1;
    return { id: 'benchmark', ...serialise(state) };
  } finally {
    await server.close();
  }
}

async function seed(page: Page, park: SavedPark): Promise<void> {
  await page.goto(`${SITE}/?measure`);
  await page.getByRole('button', { name: 'New park' }).waitFor();
  await page.evaluate(async (saved) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('twistopia', 2);
      request.onupgradeneeded = () => {
        for (const store of ['parks', 'summaries', 'blueprints']) {
          if (request.result.objectStoreNames.contains(store)) continue;
          request.result.createObjectStore(store, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('The database did not open'));
    });
    await new Promise<void>((resolve) => {
      const transaction = database.transaction(['parks', 'summaries'], 'readwrite');
      transaction.objectStore('parks').put(saved);
      const summary = { id: saved.id, name: 'Benchmark', date: '', savedAt: 1, version: 1 };
      transaction.objectStore('summaries').put(summary);
      transaction.oncomplete = () => resolve();
    });
    database.close();
  }, park);
}

/** Opens the park at one setting, with the camera over the busiest street. */
async function open(page: Page, graphics: (typeof SETTINGS)[number]): Promise<void> {
  await page.evaluate((choice) => {
    const stored = JSON.stringify({ state: { graphics: choice }, version: 1 });
    localStorage.setItem('twistopia-settings', stored);
  }, graphics);
  await page.goto(`${SITE}/?measure`);
  await page.getByRole('button', { name: /^Load/ }).first().click();
  await page.waitForFunction(() => window.measured?.session.view !== undefined);
  await page.evaluate(() => {
    const { camera } = (window.measured as Measured).session.build;
    camera.goal = { ...camera.goal, x: 0, z: 30, yaw: 0, tilt: 0.5, distance: 95 };
  });
  // Models are downloaded and unpacked as they come into view.
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(6_000);
}

const readings = (page: Page) =>
  page.evaluate(() => {
    const { world, gl, session } = window.measured as Measured;
    const { render } = gl.info;
    return {
      people: world.people.drawn,
      calls: render.calls,
      triangles: render.triangles,
      step: session.view?.step ?? 0,
    };
  });

async function measureFrames(page: Page, graphics: (typeof SETTINGS)[number]): Promise<void> {
  await open(page, graphics);
  const before = await readings(page);
  const { times, seconds } = await page.evaluate(
    (length) =>
      new Promise<{ times: number[]; seconds: number }>((resolve) => {
        const found: number[] = [];
        const from = performance.now();
        let last = from;
        const next = () => {
          const now = performance.now();
          found.push(now - last);
          last = now;
          if (now - from < length * 1000) requestAnimationFrame(next);
          else resolve({ times: found, seconds: (now - from) / 1000 });
        };
        requestAnimationFrame(next);
      }),
    FRAMES_SECONDS,
  );
  const after = await readings(page);
  times.sort((a, b) => a - b);
  const mean = (seconds * 1000) / times.length;
  const pace = (after.step - before.step) / 60 / seconds;
  console.log(
    `${graphics.padEnd(6)} ${ms(mean)} a frame (${(1000 / mean).toFixed(0)} fps), ` +
      `${ms(share(times, 0.95))} for the slowest 5%, ${ms(share(times, 0.99))} for the slowest 1%. ` +
      `${after.people} people in view, ${after.calls} draw calls, ` +
      `${(after.triangles / 1e6).toFixed(1)} million triangles. ` +
      `The park ran at ${(pace * 100).toFixed(0)}% of normal speed.`,
  );
  if (after.people < VISIBLE) {
    console.log(`       Only ${after.people} people were in view, and there should be ${VISIBLE}.`);
    process.exitCode = 1;
  }
  if (graphics === 'medium' && mean > STEP_BUDGET) {
    console.log('       Medium is slower than 60 fps.');
    process.exitCode = 1;
  }
}

/** Plays for a long time, and reports what is still in use after each clean-up. */
async function measureMemory(page: Page, length: number): Promise<void> {
  await open(page, 'medium');
  const session = await page.context().newCDPSession(page);
  const megabytes: number[] = [];
  for (let minute = 0; minute <= length; minute++) {
    if (minute > 0) await page.waitForTimeout(60_000);
    await session.send('HeapProfiler.collectGarbage');
    const { usedSize } = await session.send('Runtime.getHeapUsage');
    const { geometries, textures } = await page.evaluate(
      () => (window.measured as Measured).gl.info.memory,
    );
    megabytes.push(usedSize / 1024 / 1024);
    console.log(
      `${String(minute).padStart(3)} min  ${(usedSize / 1024 / 1024).toFixed(1)} MB, ` +
        `${geometries} shapes and ${textures} textures on the graphics card`,
    );
  }
  // The first minutes load models, so growth is counted from a sixth of the way in.
  const settled = megabytes.slice(Math.ceil(length / 6));
  const growth = (settled.at(-1) ?? 0) - (settled[0] ?? 0);
  console.log(`Memory grew by ${growth.toFixed(1)} MB after it had settled.`);
  if (growth > (settled[0] ?? 0) * 0.1) process.exitCode = 1;
}

const [cpu] = cpus();
console.log(`${cpu?.model}, ${Math.round(totalmem() / 1024 ** 3)} GB, ${process.platform}`);
const park = await measureSteps();
const preview = LIVE
  ? undefined
  : spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT)], {
      stdio: 'ignore',
    });
const browser = await chromium.launch({
  channel: 'chromium',
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    // Otherwise the screen's own pace hides how long a frame really takes.
    ...(minutes === undefined ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : []),
  ],
});
try {
  await new Promise((resolve) => setTimeout(resolve, 1_500));
  const page = await browser.newPage({ viewport: SIZE });
  await seed(page, park);
  if (minutes === undefined) {
    console.log(`Frames at ${SIZE.width}x${SIZE.height}:`);
    for (const graphics of SETTINGS) await measureFrames(page, graphics);
  } else await measureMemory(page, minutes);
} finally {
  await browser.close();
  preview?.kill();
}
