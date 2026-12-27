import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { plainName } from './hashed-files.ts';

/**
 * The size of the first download (PRD 8.3): everything that a browser fetches from opening the
 * page until a new park can be played. A Playwright test checks that a real browser asks for
 * nothing that is not counted here.
 */

export const LARGEST_FIRST_DOWNLOAD = 10 * 1024 * 1024;

/** An empty park already has a gate, people, the weather and music. */
export const FIRST_FILES: readonly string[] = [
  // Each browser asks for some of these.
  'apple-touch-icon.png',
  'favicon.ico',
  'favicon.svg',
  'site.webmanifest',
  'models/park-gate.glb',
  'models/person.glb',
  'sounds/birds.wav',
  'sounds/music-park.wav',
  'sounds/music-title.wav',
  'sounds/rain.wav',
  'sounds/wind.wav',
];

/** The scripts and styles that a file starts, and not the ones that it only fetches later. */
export function linksIn(text: string): string[] {
  const found = [
    ...text.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="[^"]*?(assets\/[^"]+)"/g),
    // `import "./x.js"` and `from "./x.js"`, but not `import("./x.js")`.
    ...text.matchAll(/(?:\bfrom|\bimport)\s*["'`]\.\/([^"'`]+\.js)["'`]/g),
    // A worker is given to the browser by its address.
    ...text.matchAll(/["'`]?([\w./-]*?[\w-]*\.worker-[\w-]+\.js)["'`]/g),
  ];
  return [...new Set(found.map(([, file = '']) => `assets/${basename(file)}`))];
}

export interface Part {
  readonly file: string;
  readonly bytes: number;
}

/** Models and sounds have a hash in their built name. */
function builtName(folder: string, file: string): string {
  const parent = dirname(file);
  if (parent === '.' || !existsSync(join(folder, parent))) return file;
  const names = readdirSync(join(folder, parent)).map((name) => `${parent}/${name}`);
  return names.find((name) => plainName(name) === file) ?? file;
}

/** Lists the first download, from the largest file. Sizes are before any compression. */
export function firstDownload(folder: string): Part[] {
  const files = new Set(['index.html', ...FIRST_FILES.map((file) => builtName(folder, file))]);
  for (const file of files) {
    const path = join(folder, file);
    if (!existsSync(path)) throw new Error(`${path} is missing. Run pnpm run build first.`);
    if (!/\.(html|js)$/.test(file)) continue;
    for (const link of linksIn(readFileSync(path, 'utf8'))) files.add(link);
  }
  return [...files]
    .map((file) => ({ file, bytes: statSync(join(folder, file)).size }))
    .sort((a, b) => b.bytes - a.bytes);
}
