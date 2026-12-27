import { z } from './zod.ts';
import { SPEEDS } from './calendar.ts';
import { COASTER_STYLES } from './coaster/styles.ts';
import type { CoasterStyleName } from './coaster/styles.ts';
import { trackPieceSchema } from './content/schema.ts';
import { HIGHEST_LAND, LOWEST_LAND } from './building/land.ts';
import { UNDO_STEPS } from './building/edits.ts';
import { ALL_PLOTS } from './building/plots.ts';
import { PARK_TILES, TILE_KEYS } from './grid.ts';
import { MODES } from './modes.ts';
import type { Mode } from './modes.ts';
import { INCOME, SPENDING } from './money.ts';
import { EVENT_CHOICES } from './seasons.ts';
import { ACT_IDS } from './staff/acts.ts';
import { ROLES } from './staff/staff.ts';
import type { ParkState } from './state.ts';
import { THOUGHT_KINDS } from './visitors/thoughts.ts';
import type { Speed } from './calendar.ts';

/**
 * Everything that a saved park may hold. Park files come from strangers, so each one is checked
 * against this before it is opened. The game loads it only when somebody imports a file.
 *
 * `pnpm run check` also compares it with `save-format.json`, and fails if the saved form of a park
 * has changed without a new `SAVE_VERSION`.
 */

/** The most of anything that a park could sensibly hold, so that a file cannot be a trap. */
const MOST = { objects: 20_000, visitors: 2_000, people: 2_100, months: 5_000 } as const;
/** Pennies, far above anything that can be earned. */
const FORTUNE = 1e13;

const names = <T extends string>(list: readonly T[]) => z.enum(list as readonly [T, ...T[]]);
const keysOf = <T extends object>(values: T) => names(Object.keys(values) as (keyof T & string)[]);

const number = z.number().min(-1e9).max(1e9);
const count = z.int().min(0).max(1e9);
const step = z.int().min(-1e9).max(1e10);
const pennies = z.int().min(-FORTUNE).max(FORTUNE);
const positivePennies = z.int().min(0).max(FORTUNE);
const share = z.number().min(-1).max(1);
const percent = z.number().min(0).max(100);
const text = z.string().max(400);
const name = z.string().max(200);
const id = z
  .string()
  .max(80)
  .regex(/^[a-z][a-z0-9-]*$/);
const along = z
  .int()
  .min(-PARK_TILES)
  .max(PARK_TILES * 2);
const tileNumber = z.int().min(-PARK_TILES).max(TILE_KEYS);
const tile = z.strictObject({ x: along, z: along });
const vector = z.strictObject({ x: number, y: number, z: number });
/** The keys of a list that is looked up by number. JSON always writes them as text. */
const byNumber = <T extends z.ZodType>(value: T) => z.record(z.string().regex(/^\d{1,9}$/), value);

const placed = {
  id: count,
  x: along,
  z: along,
  level: z.int().min(-20).max(40),
  rotation: z.literal([0, 1, 2, 3]),
};
const trading = { open: z.boolean(), price: z.int().min(0).max(1e6) };
const inspectEvery = z.int().min(0).max(1000);
const score = z.strictObject({ score: percent, reasons: z.array(text).max(20) });
const trackProblem = z.strictObject({
  rule: z.enum([
    ...['missing-station', 'open-circuit', 'track-collision', 'ground', 'object-collision'],
    ...['sharp-join', 'stall', 'station-speed', 'g-force'],
  ] as const),
  from: number,
  to: number,
  explanation: text,
});
const object = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('ride'),
    ...placed,
    ...trading,
    inspectEvery,
    definition: id,
    course: z.exactOptional(z.array(tile).max(200)),
  }),
  z.strictObject({
    kind: z.literal('stall'),
    ...placed,
    ...trading,
    definition: id,
    stock: count,
  }),
  z.strictObject({ kind: z.literal('facility'), ...placed, definition: id }),
  z.strictObject({ kind: z.literal('scenery'), ...placed, definition: id }),
  z.strictObject({
    kind: z.literal('coaster'),
    ...placed,
    ...trading,
    inspectEvery,
    name,
    style: names(Object.keys(COASTER_STYLES) as CoasterStyleName[]),
    theme: id,
    station: z.exactOptional(id),
    pieces: z.array(trackPieceSchema).max(500),
    test: z
      .strictObject({
        passed: z.boolean(),
        problems: z.array(trackProblem).max(500),
        ratings: z.strictObject({ excitement: score, intensity: score, nausea: score }).nullable(),
        seconds: number,
      })
      .nullable(),
  }),
]);

const pathTile = z.strictObject({
  kind: z.enum(['path', 'queue']),
  level: z.int().min(-20).max(40),
  links: z.int().min(0).max(15),
});
const landTile = z.strictObject({
  level: z.int().min(LOWEST_LAND).max(HIGHEST_LAND),
  water: z.boolean(),
});
const category = names([...INCOME, ...SPENDING]);
const edit = z.strictObject({
  objects: z
    .array(z.strictObject({ before: object.nullable(), after: object.nullable() }))
    .max(MOST.objects),
  paths: z
    .array(
      z.strictObject({
        key: tileNumber,
        before: pathTile.nullable(),
        after: pathTile.nullable(),
      }),
    )
    .max(MOST.objects),
  land: z
    .array(z.strictObject({ key: tileNumber, before: landTile, after: landTile }))
    .max(MOST.objects),
  zones: z
    .array(z.strictObject({ key: tileNumber, before: id.nullable(), after: id.nullable() }))
    .max(MOST.objects),
  money: z.strictObject({ category, pennies }),
});

const train = z.strictObject({
  distance: number,
  speed: number,
  acceleration: number,
  phase: z.enum(['parked', 'running']),
  stalled: z.boolean(),
  lapsCompleted: count,
  gForces: z.array(z.strictObject({ vertical: number, sideways: number, forward: number })).max(40),
});
const attraction = z.strictObject({
  phase: z.enum(['loading', 'running', 'unloading', 'testing', 'broken', 'inspecting']),
  since: step,
  lastBoarding: step,
  queue: z.array(z.strictObject({ who: count, at: number })).max(MOST.people),
  riders: z
    .array(z.strictObject({ who: count, seat: count, since: step, seated: z.boolean() }))
    .max(MOST.people),
  cycles: count,
  train: train.nullable(),
  test: z
    .strictObject({
      train,
      steps: count,
      problems: z.array(trackProblem).max(500),
      figures: z.strictObject({
        topSpeed: number,
        mostVerticalG: number,
        leastVerticalG: number,
        mostSidewaysG: number,
        airtime: number,
      }),
      finished: z.boolean(),
    })
    .nullable(),
  refused: count,
  reliability: percent,
  hold: z.enum(['fault', 'inspection']).nullable(),
  builtAt: step,
  inspectedAt: step,
  breakdowns: count,
  busy: count,
  lever: z.strictObject({ seat: count, value: number }).nullable(),
  cars: z
    .array(
      z.strictObject({
        x: number,
        z: number,
        heading: number,
        speed: number,
        pushX: number,
        pushZ: number,
        progress: number,
        steer: number,
        mood: number,
      }),
    )
    .max(100)
    .nullable(),
});
const stall = z.strictObject({
  queue: z.array(count).max(MOST.people),
  serving: step.nullable(),
  sold: count,
  refused: count,
  stock: count,
  takings: positivePennies,
  costs: positivePennies,
  passed: count,
});
const facility = z.strictObject({
  users: z
    .array(z.strictObject({ who: count, place: count, since: step.nullable() }))
    .max(MOST.people),
  used: count,
  rubbish: count,
});

const walker = {
  id: count,
  ...vector.shape,
  heading: number,
  walked: number,
  tile: tileNumber,
  previous: tileNumber,
  route: z.array(vector).max(400),
  pace: z.number().min(0).max(20),
};
const task = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.enum(['repair', 'inspect', 'empty']), id: count }),
  z.strictObject({ kind: z.literal('clean'), tile: tileNumber }),
  z.strictObject({ kind: z.literal('perform'), tile: tileNumber }),
]);
const staff = z.strictObject({
  ...walker,
  role: names(ROLES),
  act: names(ACT_IDS).nullable(),
  activity: z.enum(['walking', 'working']),
  task: task.nullable(),
  since: step,
  area: z.strictObject({ from: tile, to: tile }).nullable(),
  hiredAt: step,
  paidUntil: step,
});
const visitor = z.strictObject({
  ...walker,
  activity: z.enum([
    ...['arriving', 'walking', 'returning', 'queueing', 'boarding', 'riding', 'alighting'],
    ...['buying', 'using', 'sitting', 'inside', 'departing'],
  ] as const),
  goal: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('wander') }),
    z.strictObject({ kind: z.enum(['attraction', 'stall', 'facility']), id: count }),
    z.strictObject({ kind: z.literal('home') }),
  ]),
  money: pennies,
  generosity: number,
  happiness: percent,
  needs: z.strictObject({
    hunger: percent,
    thirst: percent,
    tiredness: percent,
    nausea: percent,
    toilet: percent,
  }),
  thoughts: z.array(z.strictObject({ kind: names(THOUGHT_KINDS), about: name, step })).max(20),
  likes: number,
  tolerance: number,
  patience: number,
  waited: number,
  entertainedAt: step,
  knowsPark: z.boolean(),
  dropAt: step.nullable(),
  goHomeAt: step,
  chooseAt: step,
  lastRide: count,
  carrying: z.strictObject({ product: id, until: step }).nullable(),
  keeps: z.strictObject({
    arm: z.exactOptional(id),
    head: z.exactOptional(id),
    balloon: z.exactOptional(id),
  }),
  fastPass: z.boolean(),
  games: count,
});
const avatarItem = z.exactOptional(z.strictObject({ product: id, bites: count.nullable() }));

export const parkSchema = z.strictObject({
  mode: keysOf(MODES) as z.ZodEnum<{ [K in Mode]: K }>,
  challenge: z
    .strictObject({
      scenario: id,
      outcome: z.enum(['playing', 'won', 'lost']),
      endedAt: step.nullable(),
    })
    .nullable(),
  name,
  step: count,
  random: z.int().min(0).max(0xffffffff),
  speed: keysOf(SPEEDS) as z.ZodEnum<{ [K in Speed]: K }>,
  open: z.boolean(),
  money: pennies,
  unlimitedMoney: z.boolean(),
  loan: positivePennies,
  belowSince: step.nullable(),
  failed: z.boolean(),
  research: z.strictObject({
    budget: positivePennies,
    current: id.nullable(),
    spent: z.record(id, positivePennies),
    done: z.array(id).max(1000),
  }),
  weather: z
    .array(z.strictObject({ kind: z.enum(['sunny', 'cloudy', 'rainy']), until: step }))
    .max(20),
  news: z
    .array(
      z.strictObject({
        number: count,
        step,
        kind: z.enum(['good', 'bad', 'info']),
        text,
        about: count.nullable(),
      }),
    )
    .max(100),
  entryPrice: z.int().min(0).max(1e6),
  refusedEntry: count,
  fastPass: z.strictObject({ price: z.int().min(0).max(1e6).nullable(), sold: count }),
  event: names(EVENT_CHOICES),
  fireworks: z.strictObject({ nightly: z.boolean(), until: step.nullable() }),
  report: z
    .array(z.strictObject({ month: count, opening: pennies, totals: z.record(category, pennies) }))
    .min(1)
    .max(MOST.months),
  nextId: count,
  layoutVersion: count,
  objects: z.array(object).max(MOST.objects),
  paths: byNumber(pathTile),
  land: byNumber(landTile),
  zones: byNumber(id),
  plots: z
    .array(
      z
        .int()
        .min(0)
        .max(ALL_PLOTS.length - 1),
    )
    .max(ALL_PLOTS.length),
  history: z.strictObject({
    undo: z.array(edit).max(UNDO_STEPS),
    redo: z.array(edit).max(UNDO_STEPS),
  }),
  attractions: byNumber(attraction),
  stalls: byNumber(stall),
  facilities: byNumber(facility),
  litter: byNumber(z.strictObject({ litter: number, sick: number })),
  staff: z.array(staff).max(100),
  nextStaff: count,
  visitors: z.array(visitor).max(MOST.visitors),
  nextVisitor: count,
  avatar: z.discriminatedUnion('status', [
    z.strictObject({ status: z.literal('walking') }),
    z.strictObject({
      status: z.literal('queueing'),
      attraction: count,
      seat: z.enum(['front', 'back']),
    }),
    z.strictObject({ status: z.literal('riding'), attraction: count, seat: count }),
  ]),
  steering: z.strictObject({ right: share, ahead: share }),
  avatarItems: z.strictObject({
    hand: avatarItem,
    arm: avatarItem,
    head: avatarItem,
    balloon: avatarItem,
  }),
});

/** Ignores `readonly`, and that JSON writes numbered keys as text. */
type Plain<T> = T extends readonly (infer Item)[]
  ? Plain<Item>[]
  : T extends object
    ? { -readonly [Key in keyof T as Key extends number ? string : Key]: Plain<T[Key]> }
    : T;
type Matches<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
/** Fails to compile if the schema and `ParkState` ever stop saying the same thing. */
export const SCHEMA_MATCHES_STATE: Matches<
  Plain<z.infer<typeof parkSchema>>,
  Plain<ParkState>
> = true;

/** The saved form of a park, written out so that two versions can be compared. */
export const describeFormat = (): unknown => z.toJSONSchema(parkSchema, { reused: 'inline' });
