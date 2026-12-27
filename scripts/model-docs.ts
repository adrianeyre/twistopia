import type {
  Blueprint,
  FacilityDefinition,
  Light,
  Research,
  RideDefinition,
  SceneryDefinition,
  StallDefinition,
} from '../src/simulation/content/schema.ts';
import { costumeOf } from '../src/rendering/people/look.ts';
import { COASTER_STYLES } from '../src/simulation/coaster/styles.ts';
import { formatMoney } from '../src/simulation/money.ts';
import { ACTS } from '../src/simulation/staff/acts.ts';
import { STAFF_SETTINGS } from '../src/simulation/staff/staff.ts';
import type { DefinitionFile } from './definitions.ts';
import type { ModelFacts } from './model-rules.ts';

/**
 * Writes one Markdown page for everything that has a 3D model, and the lists that lead to them.
 * The facts come from the definitions and from the models themselves, so the pages cannot fall out
 * of step with the game: `pnpm run check:docs` fails if they do.
 */

export const DOCS = 'docs/models';
export const LISTS = { start: '<!-- models:start -->', end: '<!-- models:end -->' } as const;

const GROUPS = {
  people: ['Avatar and Visitors', 'Everybody has the same body, in different clothes.'],
  staff: [
    'Staff',
    'Mechanics, cleaners and entertainers. Each wears a costume over the same body.',
  ],
  coasters: [
    'Roller coasters',
    'The supplied Blueprints. The game draws the track itself, in the colours of each.',
  ],
  rides: ['Other Rides', 'Everything that is not a Coaster, from carousels to walk-throughs.'],
  stalls: ['Stalls', 'Where Visitors buy food, drink and keepsakes, or play a game.'],
  products: ['Things to buy and win', 'What each Stall sells. People carry them round the park.'],
  facilities: ['Facilities', 'What keeps Visitors comfortable and the park clean.'],
  scenery: ['Scenery', 'Plants, lights, fences and decorations.'],
  park: ['The park itself', 'What is there without being built, and what staff carry.'],
} as const;
type Group = keyof typeof GROUPS;

interface Entry {
  readonly group: Group;
  readonly id: string;
  readonly name: string;
  readonly about: string;
  /** Pictures, from the top of the repository. The first is the main one. */
  readonly pictures: readonly string[];
  readonly facts: readonly (readonly [string, string])[];
  readonly models: readonly { readonly model: string; readonly what: string }[];
  readonly definition?: string;
}

interface Sources {
  readonly definitions: readonly DefinitionFile[];
  readonly models: ReadonlyMap<string, ModelFacts>;
  /** Every picture that there is, from the top of the repository. */
  readonly pictures: ReadonlySet<string>;
}

const outOfTen = (rating: number) => `${rating} out of 10`;
const seconds = (count: number) => `${count} seconds`;
const words = (id: string) => id.replaceAll('-', ' ');
const sizeOf = ({ width, depth }: { width: number; depth: number }) =>
  `${width} by ${depth} ${width * depth === 1 ? 'tile' : 'tiles'}`;
const lightOf = (light: Light | undefined): [string, string][] =>
  light ? [['Light after dark', `Reaches ${light.radius} m`]] : [];

function entriesOf({ definitions, pictures }: Sources): Entry[] {
  const of = <T>(kind: string) =>
    definitions
      .filter((file) => file.kind === kind)
      .map(({ path, text }) => ({ path, item: JSON.parse(text) as T }));
  const names = new Map(
    definitions.map(({ id, text }) => [id, (JSON.parse(text) as { name: string }).name]),
  );
  const researchOf = (research: Research): string => {
    if (research === 'start') return 'Unlocked from the start';
    const after = research.after.map((id) => names.get(id) ?? id).join(' and ');
    return `${formatMoney(research.cost)}${after && `, after ${after}`}`;
  };
  const shots = (id: string) =>
    ['', '-close-up', '-distant', '-night', '-on-ride'].map(
      (end) => `docs/screenshots/${id}${end}.jpg`,
    );
  const found = (...files: string[]) => files.filter((file) => pictures.has(file));

  const rides = of<RideDefinition>('rides').map(({ path, item }): Entry => ({
    group: 'rides',
    id: item.id,
    name: item.name,
    about: item.description,
    pictures: found(`public/pictures/ride-${item.id}.webp`, ...shots(item.id)),
    facts: [
      ['Kind', `Ride with the \`${item.engine}\` engine`],
      ['Size', `${sizeOf(item.size)}, ${item.height} m high`],
      ['Room for', `${item.capacity} riders`],
      ['One ride takes', seconds(item.duration)],
      ['Excitement', outOfTen(item.excitement)],
      ['Intensity', outOfTen(item.intensity)],
      ['Nausea', outOfTen(item.nausea)],
      ['Costs to build', formatMoney(item.cost)],
      ['First ticket price', formatMoney(item.price)],
      ['Research', researchOf(item.research)],
      ...lightOf(item.light),
    ],
    models: [{ model: item.model, what: 'The whole Ride' }],
    definition: path,
  }));

  const coasters = of<Blueprint>('blueprints').map(({ path, item }): Entry => {
    const scenes = Object.values(item.theme.scenes).flatMap((scene) =>
      scene.kind === 'model' ? [{ model: scene.model, what: 'Scenery on the track' }] : [],
    );
    return {
      group: 'coasters',
      id: item.id,
      name: item.name,
      about: item.description,
      pictures: found(`public/pictures/blueprint-${item.id}.webp`, ...shots(item.id)),
      facts: [
        ['Kind', COASTER_STYLES[item.style].name],
        ['Room for', `${item.capacity} riders in a train`],
        ['Pieces of track', String(item.pieces.length)],
        ['Excitement', outOfTen(item.excitement)],
        ['Intensity', outOfTen(item.intensity)],
        ['Nausea', outOfTen(item.nausea)],
        ['Costs to build', formatMoney(item.cost)],
        ['First ticket price', formatMoney(item.price)],
        ['Research', researchOf(item.research)],
      ],
      models: [
        { model: item.theme.car, what: 'One car of the train' },
        { model: item.theme.station, what: 'The station' },
        ...(item.theme.shed?.crown
          ? [{ model: item.theme.shed.crown, what: 'What stands on the roof' }]
          : []),
        ...scenes,
      ],
      definition: path,
    };
  });

  const stalls = of<StallDefinition>('stalls').flatMap(({ path, item }): Entry[] => {
    const { product } = item;
    return [
      {
        group: 'stalls',
        id: item.id,
        name: item.name,
        about: item.description,
        pictures: found(`public/pictures/stall-${item.id}.webp`),
        facts: [
          ['Sells', `[${product.name}](../products/${product.model}.md)`],
          ['Size', `${sizeOf(item.size)}, ${item.height} m high`],
          ['Serves somebody in', seconds(item.serviceSeconds)],
          ['Costs to build', formatMoney(item.cost)],
          ['Research', researchOf(item.research)],
          ...lightOf(item.light),
        ],
        models: [{ model: item.model, what: 'The whole Stall' }],
        definition: path,
      },
      {
        group: 'products',
        id: product.model,
        name: product.name,
        about:
          product.kind === 'game' ? `The prize at the ${item.name}.` : `Sold at the ${item.name}.`,
        pictures: found(`docs/screenshots/models/${product.model}.jpg`),
        facts: [
          ['Kind', product.kind === 'game' ? 'Prize' : words(product.kind)],
          ['Comes from', `[${item.name}](../stalls/${item.id}.md)`],
          [product.kind === 'game' ? 'A go costs' : 'First price', formatMoney(product.price)],
          ['Each costs the park', formatMoney(product.cost)],
        ],
        models: [{ model: product.model, what: 'What people carry' }],
        definition: path,
      },
    ];
  });

  const facilities = of<FacilityDefinition>('facilities').map(({ path, item }): Entry => ({
    group: 'facilities',
    id: item.id,
    name: item.name,
    about: item.description,
    pictures: found(`public/pictures/facility-${item.id}.webp`),
    facts: [
      ['Size', `${sizeOf(item.size)}, ${item.height} m high`],
      ['Room for', `${item.capacity} at once`],
      ['Costs to build', formatMoney(item.cost)],
      ['Research', researchOf(item.research)],
      ...lightOf(item.light),
    ],
    models: [{ model: item.model, what: 'The whole Facility' }],
    definition: path,
  }));

  const PLACING = {
    ground: 'On the ground',
    edge: 'Along the side of a tile',
    queue: 'Over a queue line',
  } as const;
  const scenery = of<SceneryDefinition>('scenery').map(({ path, item }): Entry => ({
    group: 'scenery',
    id: item.id,
    name: item.name,
    about: item.description,
    pictures: found(`public/pictures/scenery-${item.id}.webp`),
    facts: [
      ['Goes', PLACING[item.placing]],
      ['Size', `${sizeOf(item.size)}, ${item.height} m high`],
      ['Costs to build', formatMoney(item.cost)],
      ...lightOf(item.light),
    ],
    models: [{ model: item.model, what: 'The whole item' }],
    definition: path,
  }));

  const HELD: Readonly<Record<string, string>> = {
    toolbox: 'What a mechanic carries',
    broom: 'What a cleaner carries',
    'balloon-bunch': 'What the entertainer carries',
  };
  const staff = [
    ...(['mechanic', 'cleaner'] as const).map((role) => ({
      ...STAFF_SETTINGS[role],
      role,
      act: null,
    })),
    ...ACTS.map(({ id, name, does }) => ({
      name,
      does,
      wage: STAFF_SETTINGS.entertainer.wage,
      role: 'entertainer' as const,
      act: id,
    })),
  ].map(({ name, does, wage, role, act }): Entry => {
    const { model, tool } = costumeOf(role, act);
    const id = act ?? role;
    return {
      group: 'staff',
      id,
      name,
      about: does,
      pictures: found(`public/pictures/staff-${id}.webp`),
      facts: [
        ['Job', STAFF_SETTINGS[role].name],
        ['Wage', `${formatMoney(wage)} a month`],
      ],
      models: [
        { model, what: tool ? 'The costume' : 'The costume, and what they hold' },
        { model: 'person', what: 'The body under the costume' },
        ...(tool ? [{ model: tool, what: HELD[tool] ?? 'What they carry' }] : []),
      ],
    };
  });

  /** Tools hang from a hand, so they are pictured in one. */
  const carriedBy = (id: string) =>
    id === 'toolbox'
      ? ['public/pictures/staff-mechanic.webp']
      : id === 'broom'
        ? ['public/pictures/staff-cleaner.webp']
        : [];
  const other = (
    group: Group,
    id: string,
    name: string,
    about: string,
    model: string,
    what: string,
  ): Entry => ({
    group,
    id,
    name,
    about,
    pictures: found(`docs/screenshots/models/${id}.jpg`, ...carriedBy(id)),
    facts: [],
    models: [{ model, what }],
  });

  return [
    other(
      'people',
      'avatar',
      'Avatar',
      'You, when you walk round the park in explore mode. The Avatar has a cap, a backpack and a blue-green top, so it is easy to find in a crowd.',
      'person',
      'The body, clothes, hair and extras',
    ),
    other(
      'people',
      'visitors',
      'Visitors',
      'Everybody who comes to the park. Height, build, skin, hair and clothes follow from the number of each Visitor, so the same one always looks the same.',
      'person',
      'The body, clothes, hair and extras',
    ),
    ...staff,
    ...coasters,
    ...rides,
    ...stalls,
    ...facilities,
    ...scenery,
    other(
      'park',
      'park-gate',
      'Park gate',
      'Where every Visitor comes in and goes home. Each park has one from the start.',
      'park-gate',
      'The whole gate',
    ),
    other(
      'park',
      'litter',
      'Litter',
      'What Visitors drop when there is no bin nearby. Cleaners sweep it up.',
      'litter',
      'One piece of litter',
    ),
    other(
      'park',
      'sick',
      'Sick',
      'What a Ride with a lot of nausea can lead to. Cleaners mop it up.',
      'sick',
      'One puddle',
    ),
    other(
      'park',
      'toolbox',
      'Toolbox',
      'What a mechanic carries to a Ride that needs a repair or an inspection.',
      'toolbox',
      'What the mechanic holds',
    ),
    other(
      'park',
      'broom',
      'Broom',
      'What a cleaner sweeps the paths with.',
      'broom',
      'What the cleaner holds',
    ),
    other(
      'park',
      'balloon-bunch',
      'Bunch of balloons',
      'What an entertainer with no prop of their own hands out.',
      'balloon-bunch',
      'What the entertainer holds',
    ),
    other(
      'park',
      'season-pumpkins',
      'Halloween pumpkins',
      'What stands beside the paths during Halloween.',
      'season-pumpkins',
      'One heap of pumpkins',
    ),
    other(
      'park',
      'season-tree',
      'Christmas tree',
      'What stands beside the paths during Christmas.',
      'season-tree',
      'One tree',
    ),
  ];
}

const HEAD = '<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->';
const count = (number: number) => number.toLocaleString('en-GB');

function pageOf(entry: Entry, models: ReadonlyMap<string, ModelFacts>): string {
  const { name, about, pictures, facts, definition } = entry;
  const up = '../../../';
  const [title] = GROUPS[entry.group];
  const [main, ...more] = pictures;
  const rows = entry.models.map(({ model, what }) => {
    const known = models.get(model);
    if (!known) throw new Error(`${name}: public/models/${model}.glb is missing.`);
    const triangles = known.levels.map((level) => count(Math.round(level.triangles))).join(', ');
    return `| [\`${model}\`](${up}public/models/${model}.glb) | ${what} | ${Math.round(known.bytes / 1024)} KB | ${triangles} | [Code](${up}scripts/models/sources/${model}.ts) |`;
  });
  const parts = entry.models.map(({ model }) => {
    const found = models.get(model)?.levels[0]?.parts ?? [];
    return `- \`${model}\`: ${found.map((part) => `\`${part}\``).join(', ')}`;
  });
  const [first] = entry.models;
  return [
    HEAD,
    '',
    `# ${name}`,
    '',
    about,
    ...(main ? ['', `![${name}](${up}${main})`] : []),
    ...(facts.length > 0
      ? [
          '',
          '## In the game',
          '',
          '| | |',
          '| --- | --- |',
          ...facts.map(([a, b]) => `| ${a} | ${b} |`),
        ]
      : []),
    '',
    entry.models.length > 1 ? '## Models' : '## Model',
    '',
    '| File | What it is | Size | Triangles, from near to far | Made by |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
    '',
    'Its parts, which the game can move or show one at a time:',
    '',
    ...parts,
    '',
    `To look at it from every side, run \`pnpm run dev\` and open <http://localhost:3240/viewer.html?model=${first?.model ?? ''}>.`,
    ...(definition ? ['', `The numbers come from [its definition](${up}${definition}).`] : []),
    ...(more.length > 0
      ? [
          '',
          '## More pictures',
          '',
          ...more.flatMap((file) => [`![${name} in a park](${up}${file})`, '']).slice(0, -1),
        ]
      : []),
    '',
    `[${title}](../README.md#${title.toLowerCase().replaceAll(' ', '-')}) · [All models](../README.md)`,
    '',
  ].join('\n');
}

const ALL = Object.keys(GROUPS) as Group[];

/** Every page by its path, and the list for the README. Throws if a model has no page. */
export function modelDocs(sources: Sources): { pages: Map<string, string>; list: string } {
  const entries = entriesOf(sources);
  const used = new Set(entries.flatMap(({ models }) => models.map(({ model }) => model)));
  const forgotten = [...sources.models.keys()].filter((model) => !used.has(model));
  if (forgotten.length > 0) {
    throw new Error(`scripts/model-docs.ts has no page for: ${forgotten.join(', ')}.`);
  }
  const pages = new Map(
    entries.map((entry) => [
      `${DOCS}/${entry.group}/${entry.id}.md`,
      pageOf(entry, sources.models),
    ]),
  );
  if (pages.size < entries.length) throw new Error('Two models have the same page.');
  const within = (group: Group) => entries.filter((entry) => entry.group === group);
  pages.set(
    `${DOCS}/README.md`,
    [
      HEAD,
      '',
      '# 3D models',
      '',
      `Everything in Twistopia that has a 3D model: ${entries.length} pages for ${sources.models.size} files. Each page has a picture, the numbers that the game uses, and the size and parts of its files.`,
      '',
      'Every model is [built by code](../guides/models-and-materials.md).',
      ...ALL.flatMap((group) => [
        '',
        `## ${GROUPS[group][0]}`,
        '',
        GROUPS[group][1],
        '',
        '| Name | About |',
        '| --- | --- |',
        ...within(group).map(
          ({ id, name, about }) => `| [${name}](${group}/${id}.md) | ${about} |`,
        ),
      ]),
      '',
    ].join('\n'),
  );
  const list = ALL.flatMap((group) => {
    const items = within(group);
    return [
      '<details>',
      `<summary><strong>${GROUPS[group][0]}</strong> (${items.length})</summary>`,
      '',
      ...items.map(({ id, name }) => `- [${name}](${DOCS}/${group}/${id}.md)`),
      '',
      '</details>',
      '',
    ];
  });
  return { pages, list: ['', ...list].join('\n') };
}

/** Puts the list between its two marks in the README. */
export function withList(readme: string, list: string): string {
  const [start, end] = [readme.indexOf(LISTS.start), readme.indexOf(LISTS.end)];
  if (start < 0 || end < start) throw new Error(`README.md needs ${LISTS.start} and ${LISTS.end}.`);
  return `${readme.slice(0, start + LISTS.start.length)}\n${list}\n${readme.slice(end)}`;
}
