import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { readDefinitions } from './definitions.ts';
import { findSaveProblems, recordProblem } from './save-format.ts';
import type { SaveFacts, SaveRecord } from './save-format.ts';

/**
 * Checks that saved parks from every version still open. `--record` writes down a new version, with
 * a sample park for the tests to open.
 */

const RECORD = 'src/simulation/save-format.json';
const SAMPLES = 'src/simulation/testing/fixtures';
const sample = (version: number) => `${SAMPLES}/save-version-${version}.json`;

function idsByKind(): Record<string, string[]> {
  const ids: Record<string, string[]> = {};
  for (const { kind, id } of readDefinitions('src/simulation/content')) (ids[kind] ??= []).push(id);
  for (const list of Object.values(ids)) list.sort();
  return ids;
}

// The definitions are found by Vite, so the simulation has to be loaded through it.
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
try {
  const load = <T>(file: string) =>
    server.ssrLoadModule(`/src/simulation/${file}`) as unknown as Promise<T>;
  const { SAVE_VERSION, OLDEST_VERSION, serialise } =
    await load<typeof import('../src/simulation/save.ts')>('save.ts');
  const { MIGRATIONS } = await load<typeof import('../src/simulation/migrate.ts')>('migrate.ts');
  const { describeFormat } =
    await load<typeof import('../src/simulation/save-schema.ts')>('save-schema.ts');
  const samples = readdirSync(SAMPLES).flatMap((file) => {
    const version = /^save-version-(\d+)\.json$/.exec(file)?.[1];
    return version === undefined ? [] : [Number(version)];
  });
  const now: SaveFacts = {
    version: SAVE_VERSION,
    oldest: OLDEST_VERSION,
    migrations: MIGRATIONS.length,
    samples,
    ids: idsByKind(),
    format: JSON.parse(JSON.stringify(describeFormat())),
  };
  const recorded = existsSync(RECORD)
    ? (JSON.parse(readFileSync(RECORD, 'utf8')) as SaveRecord)
    : undefined;

  if (process.argv.includes('--record')) {
    const problem = recordProblem(recorded, now);
    if (problem) throw new Error(problem);
    // An ID stays in the list for good, so that nobody can use it again for something else.
    const ids = Object.fromEntries(
      Object.entries(now.ids).map(([kind, list]) => [
        kind,
        [...new Set([...(recorded?.ids[kind] ?? []), ...list])].sort(),
      ]),
    );
    const { version, format } = now;
    writeFileSync(RECORD, `${JSON.stringify({ version, ids, format }, null, 1)}\n`);
    if (!samples.includes(version)) {
      const { samplePark } =
        await load<typeof import('../src/simulation/testing/sample.ts')>('testing/sample.ts');
      writeFileSync(sample(version), `${JSON.stringify(serialise(samplePark()))}\n`);
    }
    console.log(`Recorded version ${version}, with ${sample(version)}.`);
  } else {
    const problems = recorded ? findSaveProblems(recorded, now) : [`${RECORD} is missing.`];
    if (problems.length > 0) {
      console.error('Save format check failed:');
      for (const problem of problems) console.error(`  - ${problem}`);
      console.error('CONTRIBUTING.md explains how to change the save format.');
      process.exitCode = 1;
    } else {
      console.log(`Save format check passed: version ${now.version}, ${samples.length} samples.`);
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await server.close();
}
