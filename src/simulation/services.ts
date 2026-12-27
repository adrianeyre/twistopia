import { nameOf } from './building/objects.ts';
import type { PlacedFacility } from './building/objects.ts';
import { STEPS_PER_SECOND } from './calendar.ts';
import { stallDefinition } from './content/catalogue.ts';
import type { FacilityDefinition } from './content/schema.ts';
import { post } from './money.ts';
import type { FacilityState, ParkState } from './state.ts';
import { NEEDS, SERVICE_SETTINGS, within } from './visitors/needs.ts';
import type { NeedName } from './visitors/needs.ts';
import { complaintsOf, isGoodThought, think } from './visitors/thoughts.ts';
import { fancyOf, hardinessOf } from './visitors/visitor.ts';
import type { Visitor } from './visitors/visitor.ts';
import { weatherNow } from './weather.ts';

export type Service = FacilityDefinition['serves'];

interface Visit {
  readonly state: ParkState;
  readonly facility: PlacedFacility;
  readonly runtime: FacilityState;
  readonly visitor: Visitor;
}

interface ServiceRules {
  /** The need that it meets, so that nobody complains that nothing does. */
  readonly meets?: NeedName;
  /** Tiles that somebody walks to throw rubbish away here. Anything with this is a kind of bin. */
  readonly binReach?: number;
  /** How much a Visitor wants to go there just now, from 0 to 100. */
  readonly wants: (visitor: Visitor, visit: Pick<Visit, 'state' | 'facility'>) => number;
  /** What it does for them when they have finished. */
  readonly give: (visitor: Visitor, visit: Visit) => void;
}

const SET = SERVICE_SETTINGS;

/** Wants something from the point where a need sends people looking. */
const inNeed = (need: NeedName) => (visitor: Visitor) =>
  visitor.needs[need] >= NEEDS.seekAt[need] ? visitor.needs[need] : 0;

const ease = ({ needs }: Visitor, need: NeedName, by: number): void => {
  needs[need] = within(needs[need] - by);
};

/** Cheers somebody up, but never past a limit, so that staying there all day is no use. */
const comfort = (visitor: Visitor, by: number, most: number): void => {
  visitor.happiness = Math.max(visitor.happiness, Math.min(most, visitor.happiness + by));
};

const throwAway = (visitor: Visitor, runtime: FacilityState): boolean => {
  if (visitor.dropAt === null) return false;
  visitor.dropAt = null;
  runtime.rubbish++;
  return true;
};

const secondsLeft = (state: ParkState, { goHomeAt }: Visitor) =>
  (goHomeAt - state.step) / STEPS_PER_SECOND;

/** True for somebody who is wearing something that keeps the rain off. */
export const isDry = ({ keeps }: Pick<Visitor, 'keeps'>): boolean =>
  keeps.head !== undefined && 'keepsDry' in stallDefinition(keeps.head).product;

/**
 * Who goes to each kind of Facility, and what it does for them. The two stand together because what
 * a Facility gives has to end the reason for going, or people would never leave it.
 */
export const SERVICES: Readonly<Record<Service, ServiceRules>> = {
  toilet: {
    meets: 'toilet',
    wants: inNeed('toilet'),
    give: (visitor) => ease(visitor, 'toilet', 100),
  },
  rest: {
    meets: 'tiredness',
    wants: inNeed('tiredness'),
    give: (visitor) => ease(visitor, 'tiredness', 60),
  },
  'first-aid': {
    meets: 'nausea',
    wants: inNeed('nausea'),
    give: (visitor) => ease(visitor, 'nausea', 100),
  },
  map: {
    wants: ({ knowsPark }) => (knowsPark ? 0 : 25),
    give: (visitor, { state }) => {
      visitor.knowsPark = true;
      think(state, visitor, 'found-map');
    },
  },
  litter: {
    binReach: SET.litter.reach,
    // Rubbish is dealt with on the way past, so nobody plans a trip to a bin.
    wants: () => 0,
    give: (visitor, { runtime }) => void throwAway(visitor, runtime),
  },

  /** A bin that people go further for, and that the park is paid for. */
  recycling: {
    binReach: SET.recycling.reach,
    wants: () => 0,
    give: (visitor, { state, runtime }) => {
      if (!throwAway(visitor, runtime)) return;
      post(state, 'salvage', SET.recycling.worth);
      comfort(visitor, SET.recycling.happiness, 100);
    },
  },
  /** Free, but it does less than anything from a Stall. */
  water: {
    meets: 'thirst',
    wants: inNeed('thirst'),
    give: (visitor) => {
      ease(visitor, 'thirst', SET.water.thirst);
      ease(visitor, 'toilet', -SET.water.toilet);
    },
  },
  /** For people with something to eat or drink, who would like to sit down with it. */
  picnic: {
    wants: ({ carrying, needs }) =>
      carrying && needs.tiredness >= SET.picnic.from ? 40 + needs.tiredness / 2 : 0,
    give: (visitor) => {
      ease(visitor, 'tiredness', SET.picnic.tiredness);
      comfort(visitor, SET.picnic.happiness, 100);
    },
  },
  /** Somebody who has nearly run out of money can go on spending. */
  cash: {
    wants: ({ money }) => (money < SET.cash.below ? 45 : 0),
    give: (visitor) => void (visitor.money += SET.cash.pennies),
  },
  /** The less somebody likes the rain, the sooner they get out of it. */
  shelter: {
    wants: (visitor, { state }) =>
      weatherNow(state) === 'rainy' && !isDry(visitor) ? 45 * (1 - hardinessOf(visitor.id)) : 0,
    give: (visitor) => comfort(visitor, SET.shelter.happiness, SET.shelter.most),
  },
  /** Frees the arm that a prize or a bag was under, so there is room to win or buy another. */
  lockers: {
    wants: ({ keeps }) => (keeps.arm === undefined ? 0 : 24),
    give: (visitor) => {
      const others = Object.entries(visitor.keeps).filter(([place]) => place !== 'arm');
      visitor.keeps = Object.fromEntries(others);
      ease(visitor, 'tiredness', SET.lockers.tiredness);
    },
  },
  /** Only worth stopping at in the sun. */
  cooling: {
    wants: ({ needs }, { state }) =>
      weatherNow(state) === 'sunny' && needs.thirst >= SET.cooling.from ? 35 : 0,
    give: (visitor) => {
      ease(visitor, 'thirst', SET.cooling.thirst);
      comfort(visitor, SET.cooling.happiness, SET.cooling.most);
    },
  },
  /** For people who have had enough. The worse they feel, the more they want it. */
  quiet: {
    wants: ({ happiness }) => (happiness < SET.quiet.below ? 100 - happiness : 0),
    give: (visitor) => {
      comfort(visitor, SET.quiet.happiness, SET.quiet.most);
      ease(visitor, 'tiredness', SET.quiet.tiredness);
    },
  },
  /** Somebody listens to what went wrong, and points out what there is to do. */
  help: {
    wants: (visitor, { state }) => {
      const complaints = complaintsOf(state, visitor);
      return complaints >= SET.help.complaints ? Math.min(100, 20 * complaints) : 0;
    },
    give: (visitor, { state }) => {
      comfort(visitor, SET.help.happiness * complaintsOf(state, visitor), 100);
      visitor.thoughts = visitor.thoughts.filter(isGoodThought);
      visitor.knowsPark = true;
    },
  },
  /** Somebody with a flat phone was about to go home. Now they can stay a little longer. */
  charging: {
    wants: (visitor, { state, facility }) => {
      const isFlat = fancyOf(visitor.id, 'phone') < SET.charging.share;
      const isEnding = secondsLeft(state, visitor) < SET.charging.within;
      const wasHere = visitor.thoughts.some(({ about }) => about === nameOf(facility));
      const isHappy = visitor.happiness >= SET.charging.happiness;
      return isFlat && isEnding && isHappy && !wasHere ? 80 : 0;
    },
    give: (visitor, { state, facility }) => {
      visitor.goHomeAt += SET.charging.seconds * STEPS_PER_SECOND;
      think(state, visitor, 'great-ride', nameOf(facility));
    },
  },
  /** Slow walkers leave with a spring in their step, which lasts for the rest of their visit. */
  spa: {
    wants: ({ pace }) => (pace < SET.spa.below ? 30 : 0),
    give: (visitor) => {
      visitor.pace = Math.max(visitor.pace, SET.spa.pace);
      ease(visitor, 'tiredness', SET.spa.tiredness);
    },
  },
};

/** True for anything that a cleaner has to empty. */
export const takesRubbish = (serves: Service): boolean => SERVICES[serves].binReach !== undefined;
