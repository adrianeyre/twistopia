import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { format, resolveConfig } from 'prettier';
import { runnerImport } from 'vite';
import { readDefinitions } from './definitions.ts';
import { factsOf } from './model-rules.ts';
import type { ModelFacts } from './model-rules.ts';
import { createIO } from './models/pipeline.ts';

/** Writes docs/models and the list of models in the README. `--check` only compares them. */
const FOLDER = 'public/models';
const README = 'README.md';
const isCheck = process.argv.includes('--check');

// Vite loads it, because it uses parts of the game that find their files as Vite does.
const { module: docs } =
  await runnerImport<typeof import('./model-docs.ts')>('./scripts/model-docs.ts');
const { DOCS, modelDocs, withList } = docs;

const io = await createIO();
const models = new Map<string, ModelFacts>();
for (const file of readdirSync(FOLDER)
  .filter((name) => name.endsWith('.glb'))
  .sort()) {
  const bytes = readFileSync(join(FOLDER, file));
  models.set(file.slice(0, -4), factsOf(await io.readBinary(new Uint8Array(bytes)), bytes.length));
}
const listed = (folder: string): string[] =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: 'utf8' }).map((file) =>
        join(folder, file).replaceAll('\\', '/'),
      )
    : [];
const { pages, list } = modelDocs({
  definitions: readDefinitions('src/simulation/content'),
  models,
  pictures: new Set([...listed('public/pictures'), ...listed('docs/screenshots')]),
});
pages.set(README, withList(readFileSync(README, 'utf8'), list));

const options = await resolveConfig(README);
const old: string[] = [];
for (const [file, text] of pages) {
  const wanted = await format(text, { ...options, parser: 'markdown' });
  // Windows may check files out with other line ends.
  const now = existsSync(file) ? readFileSync(file, 'utf8').replaceAll('\r\n', '\n') : undefined;
  if (now === wanted) continue;
  old.push(file);
  if (isCheck) continue;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, wanted);
}
for (const file of listed(DOCS).filter((name) => name.endsWith('.md') && !pages.has(name))) {
  old.push(file);
  if (!isCheck) rmSync(file);
}

if (isCheck && old.length > 0) {
  console.error('Model pages are out of date. Run pnpm run docs:models:');
  for (const file of old) console.error(`  - ${file}`);
  process.exit(1);
}
console.log(
  isCheck
    ? `Model pages check passed: ${pages.size - 1} pages.`
    : `${pages.size - 1} pages, of which ${old.filter((file) => file !== README).length} changed.`,
);
