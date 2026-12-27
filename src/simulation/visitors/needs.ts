import type { Product } from '../content/schema.ts';

/**
 * Every setting for how Visitors feel, and the only place to change them. All feelings go from 0 to
 * 100. Happiness is good. For the others, more is worse.
 */
export const NEEDS = {
  /** How much each need grows in a minute at normal speed. */
  perMinute: { hunger: 9, thirst: 12, tiredness: 12, nausea: -14, toilet: 6 },
  /** How much of each need a Visitor arrives with, at most. */
  atGate: { hunger: 45, thirst: 45, tiredness: 15, nausea: 0, toilet: 30 },
  /** Visitors look for a way to meet a need from here. */
  seekAt: { hunger: 50, thirst: 50, tiredness: 55, nausea: 50, toilet: 55 },
  /** From here a need makes them unhappy, and they think about it. */
  badAt: 72,
  /** Happiness lost in a minute for each need that is bad. */
  badPerMinute: 9,
  /** Happiness drifts back towards this when nothing is wrong. */
  usualHappiness: 62,
  driftPerMinute: 5,
  arrivingHappiness: 70,
  /** Visitors less happy than this go home early. */
  leaveBelow: 18,
  /** What each thing does to happiness. */
  events: {
    treat: 6,
    keepsake: 8,
    wonPrize: 14,
    /** Playing a game is fun, even without a prize. */
    lostGame: 2,
    rideForEachPoint: 2.2,
    wrongRide: -8,
    litter: -1.2,
    sick: -3,
    gaveUpQueue: -9,
    soldOut: -5,
    turnedAway: -4,
    missingFacility: -4,
    beingIll: -12,
    /** For each second near an entertainer. */
    entertained: 0.5,
    /** Extra for each second near one while waiting in a queue. */
    entertainedInQueue: 0.5,
    rainPerMinute: -4,
    /** For each second of a display. */
    fireworks: 0.35,
  },
  /** How a Ride's nausea rating changes how ill riders feel, for each point. */
  nauseaForEachPoint: 9,
  /** Rides are a chance to sit down. */
  restOnRide: 6,
  /** Eating and drinking lead to this much need for a toilet. */
  toiletAfterTreat: 18,
  /** From here a Visitor may be ill on the path. */
  illAt: 82,
} as const;

/** Settings for queues and for choosing Rides. */
export const CHOOSING = {
  /** The gentlest and strongest intensity that a Visitor may like best. */
  likes: { least: 1, most: 9 },
  /** How far from their favourite intensity they are happy to go. */
  tolerance: { least: 1.4, most: 3 },
  /** The chance of picking a Ride well outside that range, compared with a perfect one. */
  outsideRange: 0.01,
  /** Seconds that a Visitor is willing to wait. */
  patience: { least: 60, most: 240 },
  /** Happiness lost for each minute in a queue. */
  waitingPerMinute: 7,
  /** The share of a wait that a fully decorated queue line makes people forget. */
  decorations: 0.6,
  entertainer: 0.5,
  /** Tiles that Visitors can see along the paths. Beyond this, they need a park map. */
  sight: 30,
  /** What somebody needs to feel before they spend money on something they do not need. */
  spendsFrom: 45,
  /** They also keep back enough money for this many more of the same thing. */
  keepsBack: 2,
  /** How tempting a game or keepsake is, next to food that somebody is starting to want. */
  temptation: 7,
  /** How much less somebody wants to play, after each game. */
  playAgain: 0.6,
  /** Food that takes away less of a need than this is not what a Visitor looks for to meet it. */
  worthwhile: 15,
} as const;

/** What each kind of Facility does, apart from those that simply meet one need in full. */
export const SERVICE_SETTINGS = {
  /** Tiles that somebody walks to reach a bin. */
  litter: { reach: 10 },
  /** Pennies that the park gets for each thing, and the happiness of having done some good. */
  recycling: { reach: 20, worth: 15, happiness: 3 },
  water: { thirst: 30, toilet: 6 },
  /** `from` is the tiredness at which somebody would rather eat sitting down. */
  picnic: { from: 20, tiredness: 40, happiness: 6 },
  /** Somebody with fewer pennies than this takes out some more. */
  cash: { below: 1_500, pennies: 3_000 },
  /** `most` is as happy as it can make anybody. */
  shelter: { happiness: 5, most: 75 },
  lockers: { tiredness: 15 },
  cooling: { from: 35, thirst: 15, happiness: 4, most: 85 },
  quiet: { below: 45, happiness: 22, most: 65, tiredness: 20 },
  /** Happiness for each complaint that somebody listens to. */
  help: { complaints: 2, happiness: 4 },
  /** The share of Visitors whose phone runs down, and when in the visit it matters, in seconds. */
  charging: { share: 0.5, within: 75, happiness: 50, seconds: 60 },
  /** Metres per second. */
  spa: { below: 1.45, pace: 1.8, tiredness: 10 },
} as const;

export interface Needs {
  hunger: number;
  thirst: number;
  tiredness: number;
  nausea: number;
  toilet: number;
}
export type NeedName = keyof Needs;
export const NEED_NAMES = Object.keys(NEEDS.perMinute) as NeedName[];

/** What a product does for each need. */
export function reliefFrom(product: Product, need: NeedName): number {
  return 'satisfies' in product ? (product.satisfies[need] ?? 0) : 0;
}

export const within = (value: number): number => Math.min(100, Math.max(0, value));

/** How much a Visitor wants a Ride of this intensity, from 0 to 1. */
export function fitFor(
  { likes, tolerance }: { readonly likes: number; readonly tolerance: number },
  intensity: number,
): number {
  const away = Math.abs(intensity - likes) / tolerance;
  return Math.max(CHOOSING.outsideRange, Math.exp(-away * away));
}
