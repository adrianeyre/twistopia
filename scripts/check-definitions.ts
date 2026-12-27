import { checkDefinitions, readDefinitions } from './definitions.ts';

const files = readDefinitions('src/simulation/content');
const problems = checkDefinitions(files);
if (problems.length > 0) {
  console.error('Definition check failed:');
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error('docs/guides/adding-a-ride.md explains each setting.');
  process.exit(1);
}
console.log(`Definition check passed: ${files.length} definitions.`);
