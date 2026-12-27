import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, renameSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Puts a hash of its contents in the name of every built model, picture and sound, as Vite
 * does for scripts. A changed model then has a new address, so an open tab never gets a model from another
 * version of the game, and the old one can stay on the site beside it.
 */

const FOLDERS = ['models', 'pictures', 'sounds'] as const;
const HASHED = /^((?:models|pictures|sounds)\/.+)-[0-9a-f]{8}(\.\w+)$/;
const NAME = 'virtual:hashed-files';

export const hashOf = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

/** The name that the game knows a file by. Every other file keeps the name that it has. */
export const plainName = (file: string): string => file.replace(HASHED, '$1$2');

/** Finds the hashed name of every model, picture and sound in a folder. */
export function hashedNames(folder: string): Record<string, string> {
  const names: Record<string, string> = {};
  for (const kind of FOLDERS) {
    if (!existsSync(join(folder, kind))) continue;
    for (const name of readdirSync(join(folder, kind)).sort()) {
      const file = `${kind}/${name}`;
      const hash = hashOf(readFileSync(join(folder, file))).slice(0, 8);
      names[file] = file.replace(/(\.\w+)$/, `-${hash}$1`);
    }
  }
  return names;
}

export function hashedFiles(): Plugin {
  let isBuild = false;
  let out = '';
  let names: Record<string, string> = {};
  return {
    name: 'hashed-files',
    configResolved({ command, publicDir, root, build }) {
      isBuild = command === 'build';
      out = resolve(root, build.outDir);
      // While developing, every file is served under its own name.
      names = isBuild ? hashedNames(publicDir) : {};
    },
    resolveId: (id) => (id === NAME ? `\0${NAME}` : undefined),
    load: (id) => (id === `\0${NAME}` ? `export default ${JSON.stringify(names)}` : undefined),
    writeBundle() {
      for (const [from, to] of Object.entries(names)) renameSync(join(out, from), join(out, to));
    },
  };
}
