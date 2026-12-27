import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { hashedNames, plainName } from './hashed-files.ts';
import { chooseOld, keepOldFiles } from './old-files.ts';
import type { ListedFile } from './old-files.ts';
import { servePages } from './pages-server.ts';
import type { PagesServer } from './pages-server.ts';

const START = new Date('2027-01-01T12:00:00Z');
const daysLater = (days: number) => new Date(START.getTime() + days * 24 * 60 * 60 * 1000);

function build(files: Readonly<Record<string, string>>): string {
  const folder = mkdtempSync(join(tmpdir(), 'build-'));
  for (const kind of ['assets', 'models', 'pictures', 'sounds']) mkdirSync(join(folder, kind));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, file)), { recursive: true });
    writeFileSync(join(folder, file), text);
  }
  return folder;
}

let server: PagesServer | undefined;
afterEach(() => server?.close());

describe('hashed names', () => {
  it('change with the contents, and lead back to the plain name', () => {
    const one = hashedNames(build({ 'models/pirate-galleon.glb': 'one' }));
    const two = hashedNames(build({ 'models/pirate-galleon.glb': 'two' }));
    const name = one['models/pirate-galleon.glb'] ?? '';
    expect(name).toMatch(/^models\/pirate-galleon-[0-9a-f]{8}\.glb$/);
    expect(two['models/pirate-galleon.glb']).not.toBe(name);
    expect(plainName(name)).toBe('models/pirate-galleon.glb');
    expect(plainName('models/pirate-galleon.glb')).toBe('models/pirate-galleon.glb');
    expect(plainName('assets/index-01234567.js')).toBe('assets/index-01234567.js');
  });
});

describe('the files of earlier versions', () => {
  it('stay through several deployments, and go after 30 days', async () => {
    const first = build({ 'assets/a-1.js': 'one', 'models/same-1.glb': 'same' });
    server = await servePages(first);
    await keepOldFiles(first, undefined, START);

    const second = build({ 'assets/a-2.js': 'two', 'models/same-1.glb': 'same' });
    const kept = await keepOldFiles(second, server.address, daysLater(10));
    expect(kept).toMatchObject({ current: 2, old: 1 });
    expect(readFileSync(join(second, 'assets/a-1.js'), 'utf8')).toBe('one');
    server.deploy(second);

    // The time counts from when a file was replaced, and not from when it was made.
    const third = build({ 'assets/a-3.js': 'three', 'models/same-1.glb': 'same' });
    await keepOldFiles(third, server.address, daysLater(39));
    expect(readdirSync(join(third, 'assets')).sort()).toEqual(['a-1.js', 'a-2.js', 'a-3.js']);
    server.deploy(third);

    const fourth = build({ 'assets/a-3.js': 'three', 'models/same-1.glb': 'same' });
    await keepOldFiles(fourth, server.address, daysLater(41));
    expect(readdirSync(join(fourth, 'assets')).sort()).toEqual(['a-2.js', 'a-3.js']);
  });

  it('are none when the site has never been deployed', async () => {
    server = await servePages(build({}));
    const kept = await keepOldFiles(build({ 'assets/a-1.js': 'one' }), server.address, START);
    expect(kept).toMatchObject({ current: 1, old: 0 });
  });

  it('stop the deployment if one is missing or has changed', async () => {
    const first = build({ 'assets/a-1.js': 'one' });
    server = await servePages(first);
    await keepOldFiles(first, undefined, START);
    writeFileSync(join(first, 'assets/a-1.js'), 'something else');
    const second = build({ 'assets/a-2.js': 'two' });
    await expect(keepOldFiles(second, server.address, START)).rejects.toThrow(/a-1\.js/);
  });

  it('cannot be written outside the site', async () => {
    const list = { files: [{ file: 'assets/../../x', sha256: 'a'.repeat(64), bytes: 1 }] };
    server = await servePages(build({ 'files.json': JSON.stringify(list) }));
    await expect(keepOldFiles(build({}), server.address, START)).rejects.toThrow(/pattern/);
  });

  it('make room for newer ones', () => {
    const file = (name: string, days: number): ListedFile => ({
      file: `models/${name}`,
      sha256: '',
      bytes: 100,
      replaced: daysLater(days).toISOString(),
    });
    const previous = [file('older', 1), file('newer', 5), file('middle', 3)];
    const current: ListedFile[] = [{ file: 'models/now', sha256: '', bytes: 100 }];
    const names = chooseOld(previous, current, daysLater(6), 300).map((each) => each.file);
    expect(names).toEqual(['models/newer', 'models/middle']);
  });
});
