import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { ALLOWED_LICENCES, ASSET_KINDS } from './asset-register.ts';

/** Collects everything that the credits screen has to name. The build and the tests both use it. */

export interface AssetCredit {
  readonly file: string;
  readonly kind: (typeof ASSET_KINDS)[number];
  readonly title: string;
  readonly source: string;
  readonly author: string;
  readonly licence: (typeof ALLOWED_LICENCES)[number];
  readonly changes: string;
}
export interface LibraryCredit {
  readonly name: string;
  readonly version: string;
  readonly licence: string;
  readonly source: string;
  /** The licence's own words, which most licences ask to be passed on. */
  readonly text: string;
}
export interface Credits {
  readonly assets: readonly AssetCredit[];
  readonly libraries: readonly LibraryCredit[];
}

const REGISTER = 'assets/register.json';
const isPlayed = ({ file }: AssetCredit) => file.startsWith('public/');

/** Everything in the game, and anything at all by somebody who has to be named. */
export const creditsFor = (assets: readonly AssetCredit[]): AssetCredit[] =>
  assets.filter((asset) => isPlayed(asset) || asset.licence.startsWith('CC-BY'));

export const readRegister = (): AssetCredit[] =>
  (JSON.parse(readFileSync(REGISTER, 'utf8')) as { assets: AssetCredit[] }).assets;

interface Package {
  readonly name: string;
  readonly version: string;
  readonly license?: string;
  readonly homepage?: string;
  readonly repository?: string | { readonly url?: string };
  readonly dependencies?: Readonly<Record<string, string>>;
}

/**
 * Finds a library as Node does: beside the one that needs it, or in any folder above. pnpm links to
 * each library, and keeps what it needs beside the real folder, so this follows the links.
 */
function folderOf(name: string, from: string): string {
  for (let folder = from; ; folder = dirname(folder)) {
    const found = join(folder, 'node_modules', name);
    if (existsSync(join(found, 'package.json'))) return realpathSync(found);
    // Every library must be credited, so never leave one out quietly.
    if (folder === dirname(folder)) throw new Error(`${name} is not installed. Run pnpm install.`);
  }
}

function linkOf({ name, homepage, repository }: Package): string {
  const url = typeof repository === 'string' ? repository : repository?.url;
  const link = url
    ?.replace(/^git\+/, '')
    .replace(/^git:/, 'https:')
    .replace(/^ssh:\/\/git@/, 'https://')
    .replace(/\.git$/, '')
    .replace(/^github:|^(?=[\w-]+\/[\w.-]+$)/, 'https://github.com/');
  if (link?.startsWith('https://')) return link;
  return homepage?.startsWith('https://') ? homepage : `https://www.npmjs.com/package/${name}`;
}

/** Every library that the game is built with, and every library that those need. */
export function readLibraries(): LibraryCredit[] {
  const found = new Map<string, LibraryCredit>();
  const visit = (folder: string) => {
    const about = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as Package;
    for (const name of Object.keys(about.dependencies ?? {})) {
      // Types are left behind when the game is built.
      if (name.startsWith('@types/')) continue;
      const next = folderOf(name, folder);
      const library = JSON.parse(readFileSync(join(next, 'package.json'), 'utf8')) as Package;
      const key = `${library.name} ${library.version}`;
      if (found.has(key)) continue;
      const file = readdirSync(next).find((each) => /^licen[cs]e(\.|$)/i.test(each));
      found.set(key, {
        name: library.name,
        version: library.version,
        licence: library.license ?? 'Unknown',
        source: linkOf(library),
        text: file ? readFileSync(join(next, file), 'utf8').trim() : '',
      });
      visit(next);
    }
  };
  visit(process.cwd());
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

export const readCredits = (): Credits => ({
  assets: creditsFor(readRegister()),
  libraries: readLibraries(),
});
