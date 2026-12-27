import type { CoasterRatings } from './ratings.ts';

/** Every safety limit for Coasters. Change them here and nowhere else. */
export const LIMITS = {
  /** The tightest bend allowed, as a radius in metres. */
  smallestRadius: 7,
  /** Room for a train and its riders, measured from the rails. */
  trainHalfWidth: 1.1,
  trainBelow: 0.8,
  trainAbove: 2.2,
  /** The speeds that a launch can be set to, in metres per second. */
  launchSpeed: { least: 5, usual: 20, most: 30 },
  /** How hard a launch can be set to push, in m/s². */
  launchPush: { least: 3, most: 16 },
  /** The shortest and longest of each kind of piece, in metres. */
  pieceLength: {
    track: { least: 1, most: 60 },
    loop: { least: 74, most: 110 },
    corkscrew: { least: 50, most: 100 },
    'barrel-roll': { least: 45, most: 90 },
  },
  /** The fastest a train may enter the station, in metres per second. */
  stationSpeed: 8,
  /** Multiples of normal gravity. Vertical G presses riders into their seats. */
  mostVerticalG: 4.5,
  leastVerticalG: -1,
  mostSidewaysG: 1.8,
  /** A test run that takes longer than this has failed, in seconds. */
  longestTestSeconds: 360,
} as const;

export type TrackRule =
  | 'missing-station'
  | 'open-circuit'
  | 'track-collision'
  | 'ground'
  | 'object-collision'
  | 'sharp-join'
  | 'stall'
  | 'station-speed'
  | 'g-force';

export interface TrackProblem {
  readonly rule: TrackRule;
  /** Where to highlight, in metres along the track. */
  readonly from: number;
  readonly to: number;
  readonly explanation: string;
}

export interface TestReport {
  readonly passed: boolean;
  readonly problems: readonly TrackProblem[];
  /** Worked out from the test run. Null if the Coaster did not pass. */
  readonly ratings: CoasterRatings | null;
  /** How long one lap took, in seconds. */
  readonly seconds: number;
}
