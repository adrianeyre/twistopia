import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { hashOf } from './hashed-files.ts';

/**
 * Keeps the files of earlier versions on the site. GitHub Pages replaces the whole site each time,
 * but a tab that is already open still asks for the files of its own version.
 * Every one of those has a hash in its name, so files from many versions can sit side by side.
 *
 * Each version of the site lists its files in `files.json`, so nothing has to be remembered
 * anywhere else.
 */

export const LIST = 'files.json';
/** Everything with a hash in its name. */
const FOLDERS = ['assets', 'models', 'pictures', 'sounds'] as const;
/** How long a file stays after the last version that used it. */
const KEEP_DAYS = 30;
/** GitHub Pages allows 1 GB. */
const LARGEST_SITE = 900_000_000;
const AT_ONCE = 8;
const TRIES = 3;

const listSchema = z.object({
  files: z.array(
    z.object({
      // It becomes a path on this computer, so it must stay inside one of the folders.
      file: z.string().regex(/^(assets|models|pictures|sounds)\/\w[\w.-]*$/),
      sha256: z.string().regex(/^[0-9a-f]{64}$/),
      bytes: z.int().min(0),
      /** When a newer version stopped using it. Missing while it is in use. */
      replaced: z.iso.datetime().optional(),
    }),
  ),
});
export type ListedFile = z.infer<typeof listSchema>['files'][number];

const sum = (files: readonly { bytes: number }[]) =>
  files.reduce((total, { bytes }) => total + bytes, 0);

function filesOf(folder: string): ListedFile[] {
  return FOLDERS.flatMap((kind) =>
    readdirSync(join(folder, kind))
      .sort()
      .map((name) => {
        const contents = readFileSync(join(folder, kind, name));
        return { file: `${kind}/${name}`, sha256: hashOf(contents), bytes: contents.length };
      }),
  );
}

/** Chooses which files of earlier versions to keep, starting with the newest. */
export function chooseOld(
  previous: readonly ListedFile[],
  current: readonly ListedFile[],
  now: Date,
  room = LARGEST_SITE,
): ListedFile[] {
  const names = new Set(current.map(({ file }) => file));
  const oldest = now.getTime() - KEEP_DAYS * 24 * 60 * 60 * 1000;
  let left = room - sum(current);
  return previous
    .filter(({ file }) => !names.has(file))
    .map((each) => ({ ...each, replaced: each.replaced ?? now.toISOString() }))
    .filter(({ replaced }) => Date.parse(replaced) >= oldest)
    .sort((a, b) => Date.parse(b.replaced) - Date.parse(a.replaced))
    .filter(({ bytes }) => (left -= bytes) >= 0);
}

/** Asks again after a failure, because one lost connection should not stop a deployment. */
async function download(address: string): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const answer = await fetch(address).catch((error: unknown) => error as Error);
    if (answer instanceof Response && (answer.ok || answer.status === 404)) return answer;
    const reason = answer instanceof Response ? `answered ${answer.status}` : answer.message;
    if (attempt === TRIES) throw new Error(`${address} could not be downloaded: ${reason}`);
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
  }
}

export interface Kept {
  readonly current: number;
  readonly old: number;
  readonly bytes: number;
}

/**
 * Adds the files of earlier versions to a new build, from the site as it is now. Without a site,
 * it only writes the list. Throws rather than leave out a file that an open tab may need.
 */
export async function keepOldFiles(
  folder: string,
  site: string | undefined,
  now = new Date(),
): Promise<Kept> {
  const current = filesOf(folder);
  let previous: ListedFile[] = [];
  if (site !== undefined) {
    // The time makes sure that no cache answers with an earlier list.
    const answer = await download(new URL(`${LIST}?at=${now.getTime()}`, site).href);
    // A site without a list has never been deployed.
    if (answer.ok) previous = listSchema.parse(await answer.json()).files;
  }
  const old = chooseOld(previous, current, now);
  const waiting = [...old];
  const work = async () => {
    for (let next = waiting.pop(); next; next = waiting.pop()) {
      const answer = await download(new URL(next.file, site).href);
      const contents = Buffer.from(await answer.arrayBuffer());
      if (!answer.ok || hashOf(contents) !== next.sha256) {
        throw new Error(`${next.file} on ${site} is not the file that its list describes.`);
      }
      mkdirSync(dirname(join(folder, next.file)), { recursive: true });
      writeFileSync(join(folder, next.file), contents);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  writeFileSync(join(folder, LIST), JSON.stringify({ files: [...current, ...old] }));
  const bytes = sum([...current, ...old]) + statSync(join(folder, LIST)).size;
  return { current: current.length, old: old.length, bytes };
}
