import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ModelSource } from './models/kit/part.ts';
import {
  compress,
  createIO,
  documentFromCode,
  documentFromFile,
  levelsOf,
} from './models/pipeline.ts';

/**
 * Builds the models that the game loads. Name some to build only those:
 *   npm run models -- gallopers burger
 */
const CODE = 'scripts/models/sources';
const FILES = 'assets/source';
const OUT = 'public/models';

const listed = (folder: string, extension: string) =>
  existsSync(folder)
    ? readdirSync(folder)
        .filter((file) => extname(file) === extension)
        .map((file) => ({ name: basename(file, extension), path: join(folder, file) }))
    : [];

const wanted = process.argv.slice(2);
const sources = [...listed(CODE, '.ts'), ...listed(FILES, '.glb')].filter(
  ({ name }) => wanted.length === 0 || wanted.includes(name),
);
const missing = wanted.filter((name) => !sources.some((source) => source.name === name));
if (missing.length > 0) {
  console.error(`No source model called ${missing.join(', ')} in ${CODE} or ${FILES}.`);
  process.exit(1);
}

const io = await createIO();
mkdirSync(OUT, { recursive: true });
for (const { name, path } of sources) {
  const document = path.endsWith('.glb')
    ? await documentFromFile(await io.read(path))
    : documentFromCode(
        ((await import(pathToFileURL(path).href)) as { default: ModelSource }).default,
      );
  const file = join(OUT, `${name}.glb`);
  await io.write(file, await compress(document));
  const triangles = levelsOf(document).map((level) => Math.round(level.triangles).toLocaleString());
  const size = (statSync(file).size / 1024).toFixed(0);
  console.log(`${name}: ${size} KB, triangles ${triangles.join(' → ')}`);
}
