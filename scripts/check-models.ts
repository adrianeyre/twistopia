import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type {
  Blueprint,
  RideDefinition,
  SceneryDefinition,
  StallDefinition,
} from '../src/simulation/content/schema.ts';
import { costumeOf } from '../src/rendering/people/look.ts';
import { ACTS } from '../src/simulation/staff/acts.ts';
import { readDefinitions } from './definitions.ts';
import { coasterSubject, factsOf, findModelProblems, rideSubject } from './model-rules.ts';
import type { ModelFacts, Subject } from './model-rules.ts';
import { createIO } from './models/pipeline.ts';

const FOLDER = 'public/models';
const io = await createIO();
const facts = new Map<string, ModelFacts>();
for (const file of readdirSync(FOLDER).filter((name) => name.endsWith('.glb'))) {
  const bytes = readFileSync(join(FOLDER, file));
  facts.set(file.slice(0, -4), factsOf(await io.readBinary(new Uint8Array(bytes)), bytes.length));
}

const listed = readDefinitions('src/simulation/content');
const of = <T>(kind: string) =>
  listed.filter((file) => file.kind === kind).map((file) => JSON.parse(file.text) as T);
const simple = (name: string, model: string, part: string): Subject => ({
  name,
  models: [{ model, parts: [part] }],
});
const STAFF = [
  { name: 'Mechanic', role: 'mechanic', act: null },
  { name: 'Cleaner', role: 'cleaner', act: null },
  ...ACTS.map(({ id, name }) => ({ name, role: 'entertainer', act: id }) as const),
] as const;
const subjects = [
  ...of<RideDefinition>('rides').map(rideSubject),
  ...of<Blueprint>('blueprints').map(coasterSubject),
  ...of<StallDefinition>('stalls').flatMap(({ name, model, product }) => [
    simple(name, model, 'static'),
    simple(product.name, product.model, 'item'),
  ]),
  ...of<SceneryDefinition>('scenery').map(({ name, model }) => simple(name, model, 'static')),
  simple('Park gate', 'park-gate', 'static'),
  simple('Visitors', 'person', 'head'),
  ...STAFF.map(({ name, role, act }): Subject => {
    const { model, tool } = costumeOf(role, act);
    return {
      name,
      models: [
        // Without a tool, the costume brings something of its own to hold.
        { model, parts: ['head', 'chest', ...(tool ? [] : ['prop'])] },
        ...(tool ? [{ model: tool, parts: ['item'] }] : []),
      ],
    };
  }),
];

const problems = findModelProblems(subjects, facts);
if (problems.length > 0) {
  console.error('Model check failed:');
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error('docs/guides/models-and-materials.md explains how models are made.');
  process.exit(1);
}
console.log(`Model check passed: ${facts.size} models.`);
