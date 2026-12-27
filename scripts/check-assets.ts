import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { findRegisterProblems, isAssetFile } from './asset-register.ts';

const REGISTER = 'assets/register.json';

// Everything Git tracks or would add. "-z" keeps unusual file names intact.
const files = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  { encoding: 'utf8' },
)
  .split('\0')
  .filter((file) => file !== '' && existsSync(file));

const problems = findRegisterProblems(JSON.parse(readFileSync(REGISTER, 'utf8')), files);

if (problems.length > 0) {
  console.error(`Asset licence check failed (${REGISTER}):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error('CONTRIBUTING.md explains how to add an asset.');
  process.exit(1);
}
console.log(`Asset licence check passed: ${files.filter(isAssetFile).length} asset(s) registered.`);
