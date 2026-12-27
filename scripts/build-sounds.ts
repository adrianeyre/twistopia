import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SOUNDS } from './sounds/recipes.ts';
import { RATE, toWav } from './sounds/synth.ts';

/**
 * Makes every sound in the game from a recipe, and lists it in the licence register. Run it with
 * `pnpm run sounds` after a change to a recipe. The same recipe always gives the same file.
 */

const FOLDER = 'public/sounds';
const REGISTER = 'assets/register.json';

interface Entry {
  readonly file: string;
}

mkdirSync(FOLDER, { recursive: true });
const register = JSON.parse(readFileSync(REGISTER, 'utf8')) as { assets: Entry[] };
const others = register.assets.filter(({ file }) => !file.startsWith(`${FOLDER}/`));
const entries = Object.entries(SOUNDS).map(([name, { title, make }]) => {
  const samples = make();
  const file = `${FOLDER}/${name}.wav`;
  writeFileSync(file, toWav(samples));
  console.log(`${file}: ${(samples.length / RATE).toFixed(1)} s`);
  return {
    file,
    kind: 'sound',
    title,
    source: 'https://github.com/adrianeyre/twistopia',
    author: 'Adrian Eyre',
    licence: 'Own work',
    changes: 'None. Made by scripts/build-sounds.ts',
  };
});
const assets = [...others, ...entries].sort((a, b) => a.file.localeCompare(b.file, 'en'));
writeFileSync(REGISTER, `${JSON.stringify({ ...register, assets }, null, 2)}\n`);
