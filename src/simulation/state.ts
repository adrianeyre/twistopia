import type { PlacedObject } from './building/objects.ts';
import type { History } from './building/edits.ts';
import type { Land } from './building/land.ts';
import { HOME_PLOTS } from './building/plots.ts';
import type { Plots } from './building/plots.ts';
import type { Zones } from './building/zones.ts';
import type { AvatarItems } from './carrying.ts';
import { ParkLayout } from './building/layout.ts';
import { GATE_KEY } from './building/paths.ts';
import type { PathTile } from './building/paths.ts';
import type { Speed } from './calendar.ts';
import type { TestRun } from './coaster/validation.ts';
import type { TrainState } from './coaster/train.ts';
import { PARK_TILES } from './grid.ts';
import { MODES } from './modes.ts';
import type { Mode } from './modes.ts';
import { newMonth } from './money.ts';
import type { MonthReport } from './money.ts';
import type { NewsItem } from './news.ts';
import { createRandom, nextRandom } from './random.ts';
import type { RandomState } from './random.ts';
import { newResearch } from './research.ts';
import type { ResearchState } from './research.ts';
import type { DrivenCar, Steering } from './rides/engine.ts';
import type { Fireworks } from './fireworks.ts';
import type { FastPass } from './fast-pass.ts';
import type { EventChoice } from './seasons.ts';
import type { StaffMember } from './staff/staff.ts';
import type { Visitor } from './visitors/visitor.ts';
import type { Weather } from './weather.ts';

/** The Avatar's number wherever Visitors are listed by theirs, which start at 1. */
export const AVATAR = 0;

/** Which end of a Ride the Player would like to sit at, where there is a choice. */
export type SeatChoice = 'front' | 'back';

/** What the Avatar is doing, as far as the park is concerned. The page moves the Avatar itself. */
export type AvatarActivity =
  | { readonly status: 'walking' }
  | { readonly status: 'queueing'; readonly attraction: number; readonly seat: SeatChoice }
  | { readonly status: 'riding'; readonly attraction: number; readonly seat: number };

export interface QueuePlace {
  /** A Visitor's number, or `AVATAR`. */
  readonly who: number;
  /** Metres from the front of the queue line. */
  at: number;
}

export interface Rider {
  readonly who: number;
  readonly seat: number;
  /**
   * The step on which this rider set off. Where they go by car, it is the step on which their car
   * leaves, which may still be to come. Not used where everyone goes together.
   */
  since: number;
  /** False while still walking to the seat. */
  seated: boolean;
}

/** The moving side of a Ride or Coaster. */
export interface AttractionState {
  phase: 'loading' | 'running' | 'unloading' | 'testing' | 'broken' | 'inspecting';
  /** The step on which this phase began. */
  since: number;
  lastBoarding: number;
  readonly queue: QueuePlace[];
  riders: Rider[];
  /** Completed trips: one for each full cycle, or each rider where they go one by one. */
  cycles: number;
  train: TrainState | null;
  test: TestRun | null;
  /** Visitors this month who thought the price was too high. */
  refused: number;
  /** From 0 to 100. The lower it is, the more likely a breakdown. */
  reliability: number;
  /** Why nobody else may board, until the last riders are off and the Ride can be stopped. */
  hold: 'fault' | 'inspection' | null;
  /** The step on which it was built, which gives its age. */
  readonly builtAt: number;
  /** The step of its last inspection or repair. */
  inspectedAt: number;
  breakdowns: number;
  /** Steps spent running since the start of the day. */
  busy: number;
  /** The car whose height the Avatar controls. Null until the Player takes control. */
  lever: { readonly seat: number; readonly value: number } | null;
  /** Cars that are steered, or null for every other Ride. */
  cars: readonly DrivenCar[] | null;
}

export interface StallState {
  readonly queue: number[];
  /** The step on which the person at the front began to be served. */
  serving: number | null;
  sold: number;
  refused: number;
  /** How many of its product are left. */
  stock: number;
  /** Everything it has ever taken and cost, in pennies. */
  takings: number;
  costs: number;
  /** Visitors this month who walked past the counter. */
  passed: number;
}

/** The moving side of a Facility. */
export interface FacilityState {
  readonly users: { readonly who: number; readonly place: number; since: number | null }[];
  /** How many times it has been used. */
  used: number;
  /** Pieces of rubbish in a bin. */
  rubbish: number;
}

/** What is lying on one path tile. */
export interface Litter {
  readonly litter: number;
  readonly sick: number;
}

/** How the Player is getting on with a scenario. Its goals and rules are in its definition. */
export interface ChallengeState {
  readonly scenario: string;
  readonly outcome: 'playing' | 'won' | 'lost';
  /** The step on which it was won or lost. */
  readonly endedAt: number | null;
}

/**
 * All park state. It is plain data, so it can be compared, copied and saved. Only simulation code
 * changes it. Anything that can be worked out from it belongs in `ParkLayout` instead.
 */
export interface ParkState {
  readonly mode: Mode;
  /** How a Challenge park is going, or null in every other mode. */
  challenge: ChallengeState | null;
  name: string;
  step: number;
  random: RandomState;
  speed: Speed;
  open: boolean;
  /** Pennies. */
  money: number;
  unlimitedMoney: boolean;
  /** Pennies still owed to the bank. */
  loan: number;
  /** The step on which the balance went below zero, or null while it is not. */
  belowSince: number | null;
  /** True once a Career park has been in debt for too long. Nothing can happen in it after that. */
  failed: boolean;
  readonly research: ResearchState;
  weather: Weather;
  news: readonly NewsItem[];
  entryPrice: number;
  /** Visitors this month who turned back at the gate because of the entry price. */
  refusedEntry: number;
  fastPass: FastPass;
  /** The Player's choice of seasonal event. */
  event: EventChoice;
  fireworks: Fireworks;
  readonly report: MonthReport[];
  nextId: number;
  /** Goes up whenever something is built, moved or removed. */
  layoutVersion: number;
  objects: PlacedObject[];
  paths: Record<number, PathTile>;
  land: Land;
  zones: Zones;
  /** The land that the park owns. */
  plots: Plots;
  readonly history: History;
  readonly attractions: Record<number, AttractionState>;
  readonly stalls: Record<number, StallState>;
  readonly facilities: Record<number, FacilityState>;
  /** Rubbish on the paths, by tile. A change makes a new object. */
  litter: Readonly<Record<number, Litter>>;
  staff: StaffMember[];
  nextStaff: number;
  visitors: Visitor[];
  nextVisitor: number;
  avatar: AvatarActivity;
  /** How the Player is steering the car that the Avatar is in. */
  steering: Steering;
  /** What the Avatar has taken from Stalls. None of it ever costs anything. */
  avatarItems: AvatarItems;
}

/** Tiles of path that lead in from the gate of a new park. */
const FIRST_PATH = 6;

export interface NewPark {
  readonly mode: Mode;
  readonly seed: number;
  readonly name: string;
  readonly unlimitedMoney: boolean;
  /** Which scenario to start, in Challenge mode. */
  readonly scenario?: string;
}

export function createPark({ mode, seed, name, unlimitedMoney }: NewPark): ParkState {
  const { startingMoney } = MODES[mode];
  const paths: Record<number, PathTile> = {};
  for (let index = 0; index < FIRST_PATH; index++) {
    paths[GATE_KEY - index * PARK_TILES] = { kind: 'path', level: 0, links: 0 };
  }
  return {
    mode,
    challenge: null,
    name,
    step: 0,
    random: createRandom(seed),
    speed: 'normal',
    open: false,
    money: startingMoney,
    unlimitedMoney: unlimitedMoney && mode === 'sandbox',
    loan: 0,
    belowSince: null,
    failed: false,
    research: newResearch(),
    weather: [],
    news: [],
    entryPrice: 500,
    refusedEntry: 0,
    fastPass: { price: null, sold: 0 },
    event: 'calendar',
    fireworks: { nightly: true, until: null },
    report: [newMonth(0, startingMoney)],
    nextId: 1,
    layoutVersion: 1,
    objects: [],
    paths,
    land: {},
    zones: {},
    plots: HOME_PLOTS,
    history: { undo: [], redo: [] },
    attractions: {},
    stalls: {},
    facilities: {},
    litter: {},
    staff: [],
    nextStaff: 1,
    visitors: [],
    nextVisitor: 1,
    avatar: { status: 'walking' },
    steering: { right: 0, ahead: 0 },
    avatarItems: {},
  };
}

/** Takes the next random number, from 0 up to 1. */
export function roll(state: ParkState): number {
  const { value, state: next } = nextRandom(state.random);
  state.random = next;
  return value;
}

const layouts = new WeakMap<ParkState, { version: number; layout: ParkLayout }>();
export function layoutOf(state: ParkState): ParkLayout {
  const known = layouts.get(state);
  if (known?.version === state.layoutVersion) return known.layout;
  const layout = new ParkLayout(state);
  layouts.set(state, { version: state.layoutVersion, layout });
  return layout;
}

const buildings = new WeakMap<readonly PlacedObject[], readonly Building[]>();
export type Building = Exclude<PlacedObject, { kind: 'scenery' }>;

/** Everything but the scenery, of which there can be thousands of pieces that do nothing. */
export function buildingsOf({ objects }: Pick<ParkState, 'objects'>): readonly Building[] {
  let found = buildings.get(objects);
  if (!found) {
    found = objects.filter((object): object is Building => object.kind !== 'scenery');
    buildings.set(objects, found);
  }
  return found;
}

export const findObject = (state: ParkState, id: number): PlacedObject | undefined =>
  state.objects.find((object) => object.id === id);

/** Swaps an object for a changed copy of itself. */
export function replaceObject(state: ParkState, object: PlacedObject): void {
  state.objects = state.objects.map((other) => (other.id === object.id ? object : other));
}
