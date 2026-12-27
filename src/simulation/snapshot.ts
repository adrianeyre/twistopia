import { takeChallenge } from './challenge.ts';
import type { ChallengeSnapshot } from './challenge.ts';
import { isAttraction } from './building/objects.ts';
import type { PlacedObject } from './building/objects.ts';
import type { Land } from './building/land.ts';
import type { Plots } from './building/plots.ts';
import type { Zones } from './building/zones.ts';
import type { Paths } from './building/paths.ts';
import { STEPS_PER_DAY } from './calendar.ts';
import { namesOf } from './carrying.ts';
import type { AvatarItems } from './carrying.ts';
import type { Speed } from './calendar.ts';
import type { GForces } from './coaster/train.ts';
import { monthsLeft } from './debt.ts';
import type { FastPass } from './fast-pass.ts';
import { eventAt } from './seasons.ts';
import type { EventChoice, SeasonalEvent } from './seasons.ts';
import type { Mode } from './modes.ts';
import type { MonthReport } from './money.ts';
import type { ResearchState } from './research.ts';
import { expectedWait } from './rides/operate.ts';
import { describeStaff } from './staff/staff.ts';
import type { ActId } from './staff/acts.ts';
import type { Area, Role } from './staff/staff.ts';
import { layoutOf } from './state.ts';
import type { AttractionState, AvatarActivity, ParkState } from './state.ts';
import { visitorOf } from './visitors/crowd.ts';
import type { Needs } from './visitors/needs.ts';
import { isGoodThought, thoughtText } from './visitors/thoughts.ts';
import type { VisitorActivity } from './visitors/visitor.ts';
import type { WeatherKind } from './weather.ts';

/** Each Visitor is a row of numbers, because hundreds of objects are slow to send. */
export const VISITOR_FIELDS = 11;
export const VISITOR = {
  id: 0,
  x: 1,
  y: 2,
  z: 3,
  heading: 4,
  walked: 5,
  activity: 6,
  /** What they carry in each place, as numbers from `productNumber`. */
  item: 7,
  arm: 8,
  head: 9,
  balloon: 10,
} as const;

const ACTIVITIES: readonly VisitorActivity[] = [
  'arriving',
  'walking',
  'returning',
  'queueing',
  'boarding',
  'riding',
  'alighting',
  'buying',
  'using',
  'sitting',
  'inside',
  'departing',
];
export const RIDING = ACTIVITIES.indexOf('riding');
export const SITTING = ACTIVITIES.indexOf('sitting');
export const INSIDE = ACTIVITIES.indexOf('inside');

export interface AttractionSnapshot {
  readonly id: number;
  readonly phase: AttractionState['phase'];
  /** The step on which the phase began. */
  readonly since: number;
  readonly queued: number;
  readonly riders: readonly {
    readonly who: number;
    readonly seat: number;
    readonly since: number;
  }[];
  readonly lever: AttractionState['lever'];
  readonly cars: AttractionState['cars'];
  readonly cycles: number;
  readonly refused: number;
  readonly reliability: number;
  readonly breakdowns: number;
  /** Days since a mechanic last looked at it. */
  readonly inspectedDaysAgo: number;
  /** Seconds that somebody who joins the queue now can expect to wait. */
  readonly wait: number;
  readonly train: {
    readonly distance: number;
    readonly speed: number;
    readonly gForces: readonly GForces[];
  } | null;
}

export interface StallSnapshot {
  readonly id: number;
  readonly queued: number;
  readonly sold: number;
  readonly refused: number;
  readonly stock: number;
  /** Pennies it has taken, and what it has cost to stock and run. */
  readonly takings: number;
  readonly costs: number;
  /** Visitors this month who walked past. */
  readonly passed: number;
}

export interface FacilitySnapshot {
  readonly id: number;
  readonly using: number;
  readonly used: number;
  readonly rubbish: number;
}

export interface StaffSnapshot {
  readonly id: number;
  readonly role: Role;
  /** Who an entertainer plays. */
  readonly act: ActId | null;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heading: number;
  readonly walked: number;
  readonly working: boolean;
  readonly doing: string;
  readonly area: Area | null;
}

/** Everything about the one Visitor that the Player is looking at. */
export interface VisitorSnapshot {
  readonly id: number;
  readonly money: number;
  readonly happiness: number;
  readonly needs: Readonly<Needs>;
  readonly likes: number;
  readonly thoughts: readonly { readonly text: string; readonly good: boolean }[];
  readonly fastPass: boolean;
  /** The names of whatever they are carrying. */
  readonly carrying: readonly string[];
}

/** The moving parts of the park. Kept small, as it is sent many times a second. */
export interface Snapshot {
  readonly step: number;
  readonly speed: Speed;
  readonly open: boolean;
  readonly money: number;
  readonly unlimitedMoney: boolean;
  readonly entryPrice: number;
  readonly refusedEntry: number;
  readonly fastPass: FastPass;
  /** The Player's choice of seasonal event, and the one that is on now. */
  readonly eventChoice: EventChoice;
  readonly event: SeasonalEvent | undefined;
  readonly fireworks: { readonly nightly: boolean; readonly showing: boolean };
  readonly visitorCount: number;
  /** `VISITOR_FIELDS` numbers for each Visitor, in the order of their numbers. */
  readonly visitors: Float32Array;
  readonly attractions: readonly AttractionSnapshot[];
  readonly stalls: readonly StallSnapshot[];
  readonly facilities: readonly FacilitySnapshot[];
  readonly staff: readonly StaffSnapshot[];
  /** The average of everybody in the park, from 0 to 100. */
  readonly happiness: number;
  readonly litter: ParkState['litter'];
  readonly weather: readonly { readonly kind: WeatherKind; readonly inDays: number }[];
  readonly news: ParkState['news'];
  readonly loan: number;
  readonly research: ResearchState;
  /** Months left to get out of debt, or null if the park is not in danger. */
  readonly monthsLeft: number | null;
  readonly failed: boolean;
  /** Null in every mode but Challenge. */
  readonly challenge: ChallengeSnapshot | null;
  readonly watched: VisitorSnapshot | null;
  readonly avatar: AvatarActivity;
  /** Metres from the front of the queue, while the Avatar is in one. */
  readonly avatarQueue: { readonly at: number; readonly ahead: number } | null;
  readonly avatarItems: AvatarItems;
}

/** What is built. Sent only when it changes. */
export interface LayoutSnapshot {
  readonly version: number;
  readonly mode: Mode;
  readonly name: string;
  readonly land: Land;
  readonly zones: Zones;
  readonly plots: Plots;
  readonly objects: readonly PlacedObject[];
  readonly paths: Paths;
  readonly warnings: Readonly<Record<number, readonly string[]>>;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

function watchedVisitor(state: ParkState, id: number | null): VisitorSnapshot | null {
  const visitor = id === null ? undefined : visitorOf(state, id);
  if (!visitor) return null;
  const { money, happiness, needs, likes, thoughts, carrying, keeps, fastPass } = visitor;
  return {
    id: visitor.id,
    money,
    happiness,
    needs: { ...needs },
    likes,
    fastPass,
    thoughts: thoughts.map((thought) => ({
      text: thoughtText(thought),
      good: isGoodThought(thought),
    })),
    carrying: namesOf({ ...keeps, ...(carrying && { hand: carrying.product }) }),
  };
}

export type ReportSnapshot = readonly MonthReport[];

/** Products are sent as their place in a list. 0 means that nothing is carried. */
export const productNumber = (products: readonly string[], product: string | undefined): number =>
  product === undefined ? 0 : products.indexOf(product) + 1;

export function takeSnapshot(
  state: ParkState,
  products: readonly string[],
  /** The Visitor that the Player is looking at, if there is one. */
  watched: number | null = null,
): Snapshot {
  const visitors = new Float32Array(state.visitors.length * VISITOR_FIELDS);
  state.visitors.forEach((visitor, index) => {
    const { id, x, y, z, heading, walked, activity, carrying, keeps } = visitor;
    const number = (product: string | undefined) => productNumber(products, product);
    // Large numbers lose detail in 32 bits, and steps repeat, so a long walk starts again.
    visitors.set(
      [
        ...[id, x, y, z, heading, walked % 4096],
        ...[ACTIVITIES.indexOf(activity), number(carrying?.product)],
        ...[number(keeps.arm), number(keeps.head), number(keeps.balloon)],
      ],
      index * VISITOR_FIELDS,
    );
  });
  const { avatar } = state;
  const queue = avatar.status === 'queueing' ? state.attractions[avatar.attraction]?.queue : [];
  const place = queue?.findIndex(({ who }) => who === 0) ?? -1;
  return {
    step: state.step,
    speed: state.speed,
    open: state.open,
    money: state.money,
    unlimitedMoney: state.unlimitedMoney,
    entryPrice: state.entryPrice,
    refusedEntry: state.refusedEntry,
    fastPass: state.fastPass,
    eventChoice: state.event,
    event: eventAt(state.step, state.event),
    fireworks: {
      nightly: state.fireworks.nightly,
      showing: state.fireworks.until !== null,
    },
    visitorCount: state.visitors.length,
    visitors,
    attractions: state.objects.flatMap((object) => {
      if (!isAttraction(object)) return [];
      const runtime = state.attractions[object.id];
      if (!runtime) return [];
      const { phase, since, queue: line, riders, cycles, refused, train } = runtime;
      return {
        id: object.id,
        phase,
        since,
        queued: line.length,
        riders: riders
          .filter(({ seated }) => seated)
          .map(({ who, seat, since: began }) => ({ who, seat, since: began })),
        lever: runtime.lever,
        cars: runtime.cars,
        cycles,
        refused,
        reliability: runtime.reliability,
        breakdowns: runtime.breakdowns,
        inspectedDaysAgo: Math.floor((state.step - runtime.inspectedAt) / STEPS_PER_DAY),
        wait: expectedWait(object, runtime),
        train: train && {
          distance: train.distance,
          speed: train.speed,
          gForces: train.gForces,
        },
      };
    }),
    stalls: Object.entries(state.stalls).map(([id, stall]) => {
      const { queue: line, sold, refused, stock, takings, costs, passed } = stall;
      return { id: Number(id), queued: line.length, sold, refused, stock, takings, costs, passed };
    }),
    facilities: Object.entries(state.facilities).map(([id, { users, used, rubbish }]) => ({
      id: Number(id),
      using: users.length,
      used,
      rubbish,
    })),
    staff: state.staff.map((member) => {
      const { id, role, act, x, y, z, heading, walked, activity, area } = member;
      const working = activity === 'working';
      const doing = describeStaff(state, member);
      return { id, role, act, x, y, z, heading, walked, working, doing, area };
    }),
    happiness:
      state.visitors.reduce((sum, { happiness }) => sum + happiness, 0) /
      Math.max(1, state.visitors.length),
    litter: state.litter,
    weather: state.weather.map(({ kind }, index) => ({
      kind,
      inDays: Math.max(
        0,
        Math.round(((state.weather[index - 1]?.until ?? state.step) - state.step) / STEPS_PER_DAY),
      ),
    })),
    news: state.news,
    loan: state.loan,
    research: state.research,
    monthsLeft: monthsLeft(state) ?? null,
    failed: state.failed,
    challenge: takeChallenge(state),
    watched: watchedVisitor(state, watched),
    avatar,
    avatarQueue: queue && place >= 0 ? { at: queue[place]?.at ?? 0, ahead: place } : null,
    avatarItems: state.avatarItems,
  };
}

export function takeLayout(state: ParkState): LayoutSnapshot {
  const layout = layoutOf(state);
  const warnings: Record<number, readonly string[]> = {};
  for (const { id } of state.objects) {
    const found = (layout.attraction(id) ?? layout.stall(id) ?? layout.facility(id))?.warnings;
    if (found && found.length > 0) warnings[id] = found;
  }
  return {
    version: state.layoutVersion,
    mode: state.mode,
    name: state.name,
    land: state.land,
    zones: state.zones,
    plots: state.plots,
    objects: state.objects,
    paths: state.paths,
    warnings,
    canUndo: state.history.undo.length > 0,
    canRedo: state.history.redo.length > 0,
  };
}
