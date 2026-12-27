import type { Research, TrackPiece } from '../content/schema.ts';
import { LIMITS } from './limits.ts';
import type { TrainDesign } from './train.ts';

/** How the track is made, which decides its shape and what holds it up. */
export interface TrackBuild {
  /**
   * `layers` is stacked wood, `tubes` has one round spine, `truss` is a steel lattice, and `trough`
   * is a channel of water.
   */
  readonly rails: 'layers' | 'tubes' | 'truss' | 'sleepers' | 'narrow' | 'trough';
  /** True where the train hangs under the rails, which are then held from above. */
  readonly hangs?: true;
  /** Height of the rails in the station. Left out, they are just above the ground. */
  readonly base?: number;
  /** Half the distance between the rails, in metres. The train's wheels are the same. */
  readonly gauge: number;
  /** A `trestle` has two timber legs that lean out. A `column` is steel, and stands alone. */
  readonly supports: 'trestle' | 'column';
  /** Metres between supports, where nothing is in the way. */
  readonly spacing: number;
  /** From the rails to what the supports hold, in metres: down, or up where the train hangs. */
  readonly depth: number;
}

/** The space that a train and its riders need above and below the rails, in metres. */
export interface TrainSpace {
  readonly above: number;
  readonly below: number;
}

export interface CoasterSeat {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Degrees that the seat is turned to the left. Left out, it faces the way that the train goes. */
  readonly turn?: number;
}

/** Everything that Coasters of one kind have in common. */
export interface CoasterStyle {
  readonly name: string;
  /** The Blueprint that a Coaster of the Player's own design looks like. */
  readonly theme: string;
  readonly build: TrackBuild;
  readonly train: TrainDesign;
  /** Seats in one car, measured from the track in the middle of the car. */
  readonly seats: readonly CoasterSeat[];
  /** Left out, the riders are above the rails. */
  readonly space?: TrainSpace;
  /** True where riders lie face down, and fly head first. */
  readonly prone?: true;
  /** How far each car spins for every degree that the track turns. Left out, cars do not spin. */
  readonly spin?: number;
  /** True where a dark building covers the whole of the track outside the station. */
  readonly shed?: true;
  /** Pieces that make no sense for this kind of train. */
  readonly without?: readonly TrackPiece['kind'][];
  /** What the brakes are called, where they are something else. */
  readonly brakes?: string;
  readonly pennies: {
    readonly train: number;
    readonly station: number;
    readonly perMetre: number;
    /** Added to each metre for every metre of height, for the supports. */
    readonly perMetreOfHeight: number;
    readonly liftPerMetre: number;
    readonly brakesPerMetre: number;
    readonly launchPerMetre: number;
    readonly inversionPerMetre: number;
    /** For each tunnel or model that the train goes through or past. */
    readonly scene: number;
  };
  readonly runningCost: { readonly base: number; readonly perMetre: number };
  /** How quickly a launch speeds the train up, unless its piece says otherwise. In m/s². */
  readonly launchPush: number;
  readonly liftSpeed: number;
  readonly brakeSpeed: number;
  /** The first price of a Coaster that the Player designs, in pennies. */
  readonly price: number;
  /** What Career needs before the Player can design one. */
  readonly research: Research;
}

export const COASTER_STYLES = {
  wooden: {
    name: 'Wooden Coaster',
    theme: 'timber-fang',
    build: { rails: 'layers', gauge: 0.55, supports: 'trestle', spacing: 4.2, depth: 0.62 },
    train: { cars: 5, carSpacing: 3, rollingFriction: 0.012, airResistance: 0.0006 },
    seats: [
      { x: -0.36, y: 0.56, z: -0.42 },
      { x: 0.36, y: 0.56, z: -0.42 },
      { x: -0.36, y: 0.56, z: 0.72 },
      { x: 0.36, y: 0.56, z: 0.72 },
    ],
    pennies: {
      train: 220_000,
      station: 120_000,
      perMetre: 1_600,
      perMetreOfHeight: 90,
      liftPerMetre: 900,
      brakesPerMetre: 700,
      launchPerMetre: 2_600,
      inversionPerMetre: 1_800,
      scene: 40_000,
    },
    runningCost: { base: 350, perMetre: 0.6 },
    launchPush: 9,
    liftSpeed: 5,
    brakeSpeed: 5,
    price: 1_000,
    research: { cost: 90_000, after: ['pirate-galleon'] },
  },
  steel: {
    name: 'Steel Coaster',
    theme: 'silver-comet',
    build: { rails: 'tubes', gauge: 0.55, supports: 'column', spacing: 8.4, depth: 0.78 },
    train: { cars: 5, carSpacing: 3, rollingFriction: 0.007, airResistance: 0.0004 },
    seats: [
      { x: -0.38, y: 0.5, z: -0.45 },
      { x: 0.38, y: 0.5, z: -0.45 },
      { x: -0.38, y: 0.5, z: 0.7 },
      { x: 0.38, y: 0.5, z: 0.7 },
    ],
    pennies: {
      train: 340_000,
      station: 160_000,
      perMetre: 2_300,
      perMetreOfHeight: 110,
      liftPerMetre: 1_000,
      brakesPerMetre: 800,
      launchPerMetre: 2_600,
      inversionPerMetre: 1_600,
      scene: 50_000,
    },
    runningCost: { base: 480, perMetre: 0.7 },
    launchPush: 9,
    liftSpeed: 5,
    brakeSpeed: 5,
    price: 1_300,
    research: { cost: 140_000, after: ['wooden', 'loop'] },
  },
  launched: {
    name: 'Launched Coaster',
    theme: 'ion-burst',
    build: { rails: 'truss', gauge: 0.6, supports: 'column', spacing: 9.4, depth: 1 },
    train: { cars: 4, carSpacing: 3.4, rollingFriction: 0.006, airResistance: 0.00035 },
    seats: [
      { x: -0.4, y: 0.46, z: -0.5 },
      { x: 0.4, y: 0.46, z: -0.5 },
      { x: -0.4, y: 0.46, z: 0.75 },
      { x: 0.4, y: 0.46, z: 0.75 },
    ],
    pennies: {
      train: 420_000,
      station: 180_000,
      perMetre: 2_500,
      perMetreOfHeight: 120,
      liftPerMetre: 1_000,
      brakesPerMetre: 900,
      launchPerMetre: 2_400,
      inversionPerMetre: 1_600,
      scene: 50_000,
    },
    runningCost: { base: 620, perMetre: 0.8 },
    launchPush: 11,
    liftSpeed: 5,
    brakeSpeed: 5,
    price: 1_500,
    research: { cost: 180_000, after: ['steel'] },
  },
  mine: {
    name: 'Mine Train',
    theme: 'gold-gulch',
    build: { rails: 'sleepers', gauge: 0.5, supports: 'trestle', spacing: 4.8, depth: 0.56 },
    train: { cars: 5, carSpacing: 2.9, rollingFriction: 0.012, airResistance: 0.0007 },
    seats: [
      { x: -0.34, y: 0.56, z: -0.42 },
      { x: 0.34, y: 0.56, z: -0.42 },
      { x: -0.34, y: 0.56, z: 0.66 },
      { x: 0.34, y: 0.56, z: 0.66 },
    ],
    pennies: {
      train: 200_000,
      station: 120_000,
      perMetre: 1_500,
      perMetreOfHeight: 90,
      liftPerMetre: 800,
      brakesPerMetre: 700,
      launchPerMetre: 2_600,
      inversionPerMetre: 1_800,
      scene: 45_000,
    },
    runningCost: { base: 330, perMetre: 0.6 },
    launchPush: 7,
    liftSpeed: 4,
    brakeSpeed: 5,
    price: 900,
    research: { cost: 80_000, after: ['junior'] },
  },
  junior: {
    name: 'Junior Coaster',
    theme: 'caterpillar-capers',
    build: { rails: 'narrow', gauge: 0.4, supports: 'column', spacing: 5.4, depth: 0.42 },
    train: { cars: 6, carSpacing: 2.3, rollingFriction: 0.012, airResistance: 0.0012 },
    seats: [
      { x: -0.29, y: 0.5, z: 0.18 },
      { x: 0.29, y: 0.5, z: 0.18 },
    ],
    pennies: {
      train: 90_000,
      station: 70_000,
      perMetre: 1_100,
      perMetreOfHeight: 70,
      liftPerMetre: 500,
      brakesPerMetre: 500,
      launchPerMetre: 2_200,
      inversionPerMetre: 1_800,
      scene: 30_000,
    },
    runningCost: { base: 190, perMetre: 0.5 },
    launchPush: 4,
    liftSpeed: 3,
    brakeSpeed: 4,
    price: 600,
    research: { cost: 45_000, after: ['helter-skelter'] },
  },
  inverted: {
    name: 'Inverted Coaster',
    theme: 'night-talon',
    build: {
      rails: 'tubes',
      gauge: 0.5,
      supports: 'column',
      spacing: 8.4,
      depth: 0.78,
      hangs: true,
      base: 2.9,
    },
    space: { above: 0.9, below: 2.3 },
    train: { cars: 7, carSpacing: 2.1, rollingFriction: 0.007, airResistance: 0.0004 },
    seats: [
      { x: -0.42, y: -1.4, z: 0 },
      { x: 0.42, y: -1.4, z: 0 },
    ],
    pennies: {
      train: 400_000,
      station: 190_000,
      perMetre: 2_600,
      perMetreOfHeight: 130,
      liftPerMetre: 1_000,
      brakesPerMetre: 800,
      launchPerMetre: 2_600,
      inversionPerMetre: 1_600,
      scene: 50_000,
    },
    runningCost: { base: 540, perMetre: 0.8 },
    launchPush: 10,
    liftSpeed: 5,
    brakeSpeed: 5,
    price: 1_500,
    research: { cost: 180_000, after: ['steel'] },
  },
  water: {
    name: 'Water Coaster',
    theme: 'kraken-splash',
    build: { rails: 'trough', gauge: 0.55, supports: 'trestle', spacing: 5.2, depth: 0.6 },
    train: { cars: 2, carSpacing: 4.4, rollingFriction: 0.013, airResistance: 0.0008 },
    seats: [
      { x: -0.4, y: 0.42, z: -0.95 },
      { x: 0.4, y: 0.42, z: -0.95 },
      { x: -0.4, y: 0.42, z: 0.15 },
      { x: 0.4, y: 0.42, z: 0.15 },
      { x: -0.4, y: 0.42, z: 1.25 },
      { x: 0.4, y: 0.42, z: 1.25 },
    ],
    // A boat only sits in its channel, so nothing holds it there upside down.
    without: ['loop', 'corkscrew', 'barrel-roll'],
    brakes: 'Splash',
    pennies: {
      train: 260_000,
      station: 150_000,
      perMetre: 2_100,
      perMetreOfHeight: 100,
      liftPerMetre: 900,
      brakesPerMetre: 1_400,
      launchPerMetre: 2_600,
      inversionPerMetre: 1_600,
      scene: 50_000,
    },
    runningCost: { base: 460, perMetre: 0.9 },
    launchPush: 8,
    liftSpeed: 4,
    brakeSpeed: 6,
    price: 1_200,
    research: { cost: 130_000, after: ['wooden', 'log-flume'] },
  },
  flying: {
    name: 'Flying Coaster',
    theme: 'sky-manta',
    build: {
      rails: 'truss',
      gauge: 0.6,
      supports: 'column',
      spacing: 9.4,
      depth: 1,
      hangs: true,
      base: 2.9,
    },
    space: { above: 1.1, below: 1.8 },
    train: { cars: 6, carSpacing: 2.6, rollingFriction: 0.006, airResistance: 0.00035 },
    seats: [
      { x: -0.45, y: -0.95, z: 0.1 },
      { x: 0.45, y: -0.95, z: 0.1 },
    ],
    prone: true,
    pennies: {
      train: 460_000,
      station: 200_000,
      perMetre: 2_800,
      perMetreOfHeight: 130,
      liftPerMetre: 1_000,
      brakesPerMetre: 900,
      launchPerMetre: 2_600,
      inversionPerMetre: 1_600,
      scene: 50_000,
    },
    runningCost: { base: 640, perMetre: 0.8 },
    launchPush: 10,
    liftSpeed: 5,
    brakeSpeed: 5,
    price: 1_600,
    research: { cost: 200_000, after: ['inverted'] },
  },
  spinning: {
    name: 'Spinning Coaster',
    theme: 'teacup-tornado',
    build: { rails: 'narrow', gauge: 0.5, supports: 'column', spacing: 5.4, depth: 0.42 },
    train: { cars: 4, carSpacing: 3.3, rollingFriction: 0.011, airResistance: 0.0009 },
    // Two pairs, back to back round the middle of the car.
    seats: [
      { x: -0.36, y: 0.62, z: -0.42 },
      { x: 0.36, y: 0.62, z: -0.42 },
      { x: 0.36, y: 0.62, z: 0.42, turn: 180 },
      { x: -0.36, y: 0.62, z: 0.42, turn: 180 },
    ],
    spin: 1.3,
    without: ['loop', 'corkscrew', 'barrel-roll'],
    pennies: {
      train: 210_000,
      station: 110_000,
      perMetre: 1_500,
      perMetreOfHeight: 90,
      liftPerMetre: 700,
      brakesPerMetre: 600,
      launchPerMetre: 2_400,
      inversionPerMetre: 1_800,
      scene: 35_000,
    },
    runningCost: { base: 330, perMetre: 0.6 },
    launchPush: 6,
    liftSpeed: 4,
    brakeSpeed: 4,
    price: 1_000,
    research: { cost: 100_000, after: ['junior', 'teacups'] },
  },
  indoor: {
    name: 'Indoor Coaster',
    theme: 'black-comet',
    build: { rails: 'tubes', gauge: 0.5, supports: 'column', spacing: 7.2, depth: 0.78 },
    train: { cars: 5, carSpacing: 2.9, rollingFriction: 0.008, airResistance: 0.0005 },
    seats: [
      { x: -0.36, y: 0.5, z: -0.45 },
      { x: 0.36, y: 0.5, z: -0.45 },
      { x: -0.36, y: 0.5, z: 0.66 },
      { x: 0.36, y: 0.5, z: 0.66 },
    ],
    shed: true,
    pennies: {
      train: 300_000,
      station: 220_000,
      perMetre: 2_700,
      perMetreOfHeight: 140,
      liftPerMetre: 900,
      brakesPerMetre: 700,
      launchPerMetre: 2_600,
      inversionPerMetre: 1_600,
      scene: 45_000,
    },
    runningCost: { base: 520, perMetre: 0.9 },
    launchPush: 9,
    liftSpeed: 5,
    brakeSpeed: 5,
    price: 1_300,
    research: { cost: 150_000, after: ['steel', 'ghost-manor'] },
  },
} as const satisfies Record<string, CoasterStyle>;

export type CoasterStyleName = keyof typeof COASTER_STYLES;

export const styleOf = (name: CoasterStyleName): CoasterStyle => COASTER_STYLES[name];
export const seatsPerTrain = ({ train, seats }: CoasterStyle): number => train.cars * seats.length;

const USUAL_SPACE: TrainSpace = { above: LIMITS.trainAbove, below: LIMITS.trainBelow };
export const spaceOf = (name: CoasterStyleName): TrainSpace => styleOf(name).space ?? USUAL_SPACE;
export const brakesName = (name: CoasterStyleName): string => styleOf(name).brakes ?? 'Brakes';
