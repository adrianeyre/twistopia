import type { CoasterStyle } from './styles.ts';
import type { TrackPiece } from '../content/schema.ts';
import { isInversion } from './inversions.ts';
import type { GForces } from './train.ts';
import type { TrackLayout } from './pieces.ts';

/** Three scores from 0 to 10, in the same units as the ratings of any other Ride. */
export interface Ratings {
  readonly excitement: number;
  readonly intensity: number;
  readonly nausea: number;
}
export type RatingName = keyof Ratings;

/** A score, with the things that did most to make it, in plain words. */
export type CoasterRatings = Readonly<
  Record<RatingName, { readonly score: number; readonly reasons: readonly string[] }>
>;

/** What a test run measures. It is plain data, so it is saved with a test that is under way. */
export interface RideFigures {
  /** Metres per second. */
  readonly topSpeed: number;
  readonly mostVerticalG: number;
  readonly leastVerticalG: number;
  readonly mostSidewaysG: number;
  /** Seconds that riders feel almost no weight. */
  readonly airtime: number;
}

export const NO_FIGURES: RideFigures = {
  topSpeed: 0,
  mostVerticalG: 1,
  leastVerticalG: 1,
  mostSidewaysG: 0,
  airtime: 0,
};

const FEELS_LIGHT = 0.35;

/** Adds one step of a test run, felt from the middle of the train. */
export function withStep(
  figures: RideFigures,
  speed: number,
  gForces: readonly GForces[],
  seconds: number,
): RideFigures {
  const { vertical, sideways } = gForces[Math.floor(gForces.length / 2)] as GForces;
  return {
    topSpeed: Math.max(figures.topSpeed, speed),
    mostVerticalG: Math.max(figures.mostVerticalG, vertical),
    leastVerticalG: Math.min(figures.leastVerticalG, vertical),
    mostSidewaysG: Math.max(figures.mostSidewaysG, Math.abs(sideways)),
    airtime: figures.airtime + (vertical < FEELS_LIGHT ? seconds : 0),
  };
}

/** What the shape of the track adds to the figures from the test run. */
interface TrackShape {
  readonly length: number;
  readonly biggestDrop: number;
  /** How many drops are worth the name. */
  readonly drops: number;
  /** How often the track changes between left, right and straight. */
  readonly turns: number;
  readonly inversions: number;
  /** Things about the kind of train, each 1 if it is true and 0 if not. */
  readonly spins: number;
  readonly hangs: number;
  readonly dark: number;
}

const SMALLEST_DROP = 4;
/** Degrees turned before a bend counts. */
const SMALLEST_TURN = 20;

export function shapeOf(
  layout: TrackLayout,
  pieces: readonly TrackPiece[],
  { spin, build, shed }: Pick<CoasterStyle, 'spin' | 'build' | 'shed'>,
): TrackShape {
  let biggestDrop = 0;
  let drops = 0;
  let top = -Infinity;
  let low = Infinity;
  for (const { position } of layout.frames) {
    if (position.y > low + 1 || low === Infinity) {
      // The track is climbing again, so the last drop is over.
      if (top - low >= SMALLEST_DROP) drops++;
      top = position.y;
      low = position.y;
    }
    top = Math.max(top, position.y);
    low = Math.min(low, position.y);
    biggestDrop = Math.max(biggestDrop, top - position.y);
  }
  if (top - low >= SMALLEST_DROP) drops++;
  let turns = 0;
  let last = 0;
  for (const { kind, turn } of pieces) {
    if (isInversion(kind)) continue;
    const side = Math.abs(turn) >= SMALLEST_TURN ? Math.sign(turn) : 0;
    if (side !== 0 && side !== last) turns++;
    last = side;
  }
  return {
    length: layout.length,
    biggestDrop,
    drops,
    turns,
    inversions: pieces.filter(({ kind }) => isInversion(kind)).length,
    spins: spin === undefined ? 0 : 1,
    hangs: build.hangs ? 1 : 0,
    dark: shed ? 1 : 0,
  };
}

type Measure = keyof typeof MEASURES;
type Figures = RideFigures & TrackShape;

const kilometres = (metresPerSecond: number) => Math.round(metresPerSecond * 3.6);
const count = (number: number, one: string) => `${number} ${one}${number === 1 ? '' : 's'}`;

/** Each measure is a share of what a very strong Coaster has, so 1 is a lot. */
const MEASURES = {
  speed: {
    share: ({ topSpeed }: Figures) => topSpeed / 30,
    reason: ({ topSpeed }: Figures) => `Top speed of ${kilometres(topSpeed)} km/h`,
  },
  drop: {
    share: ({ biggestDrop }: Figures) => biggestDrop / 40,
    reason: ({ biggestDrop }: Figures) => `Biggest drop of ${Math.round(biggestDrop)} m`,
  },
  drops: {
    share: ({ drops }: Figures) => drops / 8,
    reason: ({ drops }: Figures) => count(drops, 'drop'),
  },
  length: {
    share: ({ length }: Figures) => length / 1_000,
    reason: ({ length }: Figures) => `${Math.round(length)} m of track`,
  },
  turns: {
    share: ({ turns }: Figures) => turns / 8,
    reason: ({ turns }: Figures) => `${count(turns, 'change')} of direction`,
  },
  press: {
    share: ({ mostVerticalG }: Figures) => Math.max(0, mostVerticalG - 1) / 3.5,
    reason: ({ mostVerticalG }: Figures) =>
      `Riders pressed down with up to ${mostVerticalG.toFixed(1)} G`,
  },
  sideways: {
    share: ({ mostSidewaysG }: Figures) => mostSidewaysG / 1.8,
    reason: ({ mostSidewaysG }: Figures) =>
      `Riders pushed sideways with up to ${mostSidewaysG.toFixed(1)} G`,
  },
  airtime: {
    share: ({ airtime }: Figures) => airtime / 8,
    reason: ({ airtime }: Figures) => `${airtime.toFixed(1)} seconds of feeling weightless`,
  },
  inversions: {
    share: ({ inversions }: Figures) => inversions / 4,
    reason: ({ inversions }: Figures) => `Goes upside down ${count(inversions, 'time')}`,
  },
  spins: { share: ({ spins }: Figures) => spins, reason: () => 'Cars that spin' },
  hangs: { share: ({ hangs }: Figures) => hangs, reason: () => 'Nothing under your feet' },
  dark: { share: ({ dark }: Figures) => dark, reason: () => 'Racing through the dark' },
} as const;

/**
 * Every setting for ratings, and the only place to change them. Each number is how many points a
 * measure adds when its share is 1. The base is what the gentlest Coaster scores.
 */
export const RATING_SETTINGS: Readonly<
  Record<
    RatingName,
    { readonly base: number; readonly points: Readonly<Partial<Record<Measure, number>>> }
  >
> = {
  excitement: {
    base: 1.6,
    points: {
      speed: 2.6,
      drop: 2,
      drops: 1.4,
      length: 1.6,
      turns: 1.2,
      airtime: 1.6,
      inversions: 1.8,
      spins: 0.9,
      hangs: 0.5,
      dark: 0.8,
    },
  },
  intensity: {
    base: 0.8,
    points: {
      speed: 2.6,
      drop: 1.8,
      press: 2.8,
      sideways: 1,
      airtime: 1,
      inversions: 2.4,
      hangs: 0.4,
      spins: 0.3,
    },
  },
  nausea: {
    base: 0.4,
    points: {
      turns: 1.8,
      sideways: 1.4,
      press: 1.2,
      drops: 0.8,
      inversions: 3.2,
      airtime: 0.6,
      spins: 2,
      hangs: 0.3,
    },
  },
};
/** No one measure may add more than this many times its points. */
const MOST_SHARE = 1.5;
const REASONS = 3;
const HIGHEST = 10;
/** Scores above this rise more and more slowly, so that two great Coasters rarely score the same. */
const LEVELS_OFF = 7.5;

function levelOff(total: number): number {
  const room = HIGHEST - LEVELS_OFF;
  if (total <= LEVELS_OFF) return total;
  return HIGHEST - room * Math.exp(-(total - LEVELS_OFF) / room);
}

/** Works out a Coaster's ratings. The same track always gives the same answer. */
export function rate(
  layout: TrackLayout,
  pieces: readonly TrackPiece[],
  run: RideFigures,
  style: Pick<CoasterStyle, 'spin' | 'build' | 'shed'>,
): CoasterRatings {
  const figures: Figures = { ...run, ...shapeOf(layout, pieces, style) };
  const score = (name: RatingName) => {
    const { base, points } = RATING_SETTINGS[name];
    const parts = (Object.entries(points) as [Measure, number][])
      .map(([measure, most]) => ({
        added: Math.min(MOST_SHARE, Math.max(0, MEASURES[measure].share(figures))) * most,
        reason: MEASURES[measure].reason(figures),
      }))
      .filter(({ added }) => added >= 0.05)
      .sort((a, b) => b.added - a.added);
    const total = parts.reduce((sum, { added }) => sum + added, base);
    return {
      score: Math.round(levelOff(total) * 10) / 10,
      reasons: parts.slice(0, REASONS).map(({ reason }) => reason),
    };
  };
  return {
    excitement: score('excitement'),
    intensity: score('intensity'),
    nausea: score('nausea'),
  };
}
