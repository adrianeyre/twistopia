import { keepOldFiles } from './old-files.ts';

/**
 * Runs before each deployment: `node scripts/keep-old-files.ts https://twistopia.adrianeyre.co.uk`.
 * Use `--first` instead of the address when there is no site yet.
 */
const [site] = process.argv.slice(2);
if (site !== '--first' && !URL.canParse(site ?? '')) {
  console.error('Give the address of the site, or --first if there is no site yet.');
  process.exit(1);
}
const { current, old, bytes } = await keepOldFiles('dist', site === '--first' ? undefined : site);
console.log(
  `The site has ${current} files of this version and ${old} of earlier ones, ` +
    `${(bytes / 1024 / 1024).toFixed(0)} MB in all.`,
);
