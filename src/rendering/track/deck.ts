import type { BufferGeometry } from 'three';
import type { PlacedCoaster } from '../../simulation/building/objects.ts';
import type { TrackBuild } from '../../simulation/coaster/styles.ts';
import type { TrackLayout } from '../../simulation/coaster/pieces.ts';
import type { TrackFrame } from '../../simulation/coaster/track.ts';
import type { CoasterTheme } from '../../simulation/content/schema.ts';
import type { MaterialName } from '../material-names.ts';
import type { Pulses } from './pulses.ts';
import { beside, pipe, strip, tint } from './shapes.ts';
import type { Timbers } from './timbers.ts';

/** Everything between the wheels and the supports, for each kind of track. */

type Colours = CoasterTheme['track'];
const [STEEL, IRON, BRAKE] = ['#aab2ba', '#3a3f45', '#d9a62c'];
const LAUNCH_RAIL = '#59616b';
const [WATER, FOAM] = ['#3f9fbf', '#eef8fb'];
/** Half the width of a channel, on the inside, and the level of its water below the rim. */
const TROUGH = { half: 1, floor: -0.44, water: -0.14, rim: 0.26 } as const;

export interface Lengthwise {
  readonly material: MaterialName;
  readonly geometry: BufferGeometry;
}

/** The parts that run the whole way round: the rails, and what carries them. */
export function railsOf(
  frames: readonly TrackFrame[],
  { rails, gauge }: TrackBuild,
  colours: Colours,
): Lengthwise[] {
  const parts: Lengthwise[] = [];
  const add = (material: MaterialName, geometry: BufferGeometry, colour: string, shade = 1) =>
    parts.push({ material, geometry: tint(geometry, colour, shade) });
  // Round pipes need fewer rings than sharp edges do.
  const rings = frames.filter((_, index) => index % 2 === 0 || index === frames.length - 1);
  for (const side of [-1, 1]) {
    const x = side * gauge;
    switch (rails) {
      case 'layers':
        add('metal', strip(frames, x, -0.02, 0.1, 0.045), colours.rails);
        // The layers of wood that carry each rail.
        add('wood', strip(frames, x, -0.165, 0.2, 0.24), colours.body);
        add('wood', strip(frames, side * 0.92, -0.52, 0.12, 0.2), colours.body, 0.84);
        break;
      case 'sleepers':
        add('metal', strip(frames, x, -0.035, 0.09, 0.07), colours.rails);
        add('wood', strip(frames, side * 0.62, -0.37, 0.2, 0.26), colours.body);
        break;
      case 'tubes':
        add('gloss', pipe(rings, x, -0.075, 0.075, 8), colours.rails);
        break;
      case 'truss':
        add('gloss', pipe(rings, x, -0.08, 0.08, 8), colours.rails);
        add('gloss', pipe(rings, side * 0.3, -0.74, 0.07, 7), colours.body);
        break;
      case 'narrow':
        add('gloss', pipe(rings, x, -0.055, 0.055, 7), colours.rails);
        break;
      case 'trough': {
        const { half, floor, rim } = TROUGH;
        const wall = side * (half + 0.05);
        add('gloss', strip(frames, wall, (floor + rim) / 2, 0.1, rim - floor), colours.body);
        add('gloss', pipe(rings, wall, rim, 0.085, 8), colours.rails);
        break;
      }
    }
  }
  if (rails === 'tubes') add('gloss', pipe(rings, 0, -0.56, 0.21, 12), colours.body);
  if (rails === 'narrow') add('gloss', pipe(rings, 0, -0.3, 0.12, 8), colours.body);
  if (rails === 'trough') {
    const { half, floor, water } = TROUGH;
    add('gloss', strip(frames, 0, floor, half * 2, 0.08), colours.body, 0.8);
    add('water', strip(frames, 0, water - 0.02, half * 2, 0.04), WATER);
  }
  return parts;
}

/** Collections of short parts, each of one material. */
export interface DeckParts {
  readonly wood: Timbers;
  readonly metal: Timbers;
  /** Painted steel, with square and round sections. */
  readonly painted: Timbers;
  readonly tubes: Timbers;
  readonly lights: Timbers;
  readonly pulses: Pulses;
}

/** Metres between ties for each kind of track. */
const TIES: Readonly<Record<TrackBuild['rails'], number>> = {
  layers: 0.85,
  sleepers: 0.72,
  tubes: 1.15,
  truss: 1.3,
  narrow: 0.9,
  trough: 1.3,
};
/** How far a tie reaches to each side, and so where the lights and the walkway go. */
const REACH: Readonly<Record<TrackBuild['rails'], number>> = {
  layers: 1.02,
  sleepers: 0.98,
  tubes: 0.66,
  truss: 0.7,
  narrow: 0.5,
  trough: 1.12,
};

function tie(
  frame: TrackFrame,
  next: TrackFrame,
  count: number,
  { rails, gauge }: TrackBuild,
  colours: Colours,
  { wood, painted, tubes }: DeckParts,
): void {
  const { up } = frame;
  const at = (x: number, y: number) => beside(frame, x, y);
  switch (rails) {
    case 'layers':
      wood.bar(at(-1.02, -0.36), at(1.02, -0.36), 0.2, 0.13, colours.ties, up);
      break;
    case 'sleepers': {
      // Laid by hand a long time ago, so no two are quite level.
      const crooked = Math.sin(count * 2.4) * 0.05;
      wood.bar(at(-0.98 + crooked, -0.15), at(0.98 + crooked, -0.15), 0.27, 0.16, colours.ties, up);
      break;
    }
    case 'tubes':
      for (const side of [-1, 1]) {
        tubes.bar(at(side * gauge, -0.1), at(side * 0.12, -0.46), 0.1, 0.1, colours.ties, up);
      }
      painted.bar(at(-gauge, -0.13), at(gauge, -0.13), 0.12, 0.05, colours.ties, up);
      break;
    case 'truss':
      painted.bar(at(-gauge - 0.06, -0.15), at(gauge + 0.06, -0.15), 0.12, 0.08, colours.ties, up);
      painted.bar(at(-0.3, -0.74), at(0.3, -0.74), 0.07, 0.07, colours.body, up);
      // Slanting bars turn four thin pipes into one stiff beam.
      for (const side of [-1, 1]) {
        const top = (from: TrackFrame) => beside(from, side * gauge, -0.12);
        const low = (from: TrackFrame) => beside(from, side * 0.3, -0.74);
        tubes.bar(low(frame), top(frame), 0.055, 0.055, colours.body, up);
        if (count % 2 === 0) tubes.bar(low(frame), top(next), 0.045, 0.045, colours.body, up);
        else tubes.bar(top(frame), low(next), 0.045, 0.045, colours.body, up);
      }
      break;
    case 'narrow':
      painted.bar(at(-0.5, -0.13), at(0.5, -0.13), 0.13, 0.05, colours.ties, up);
      painted.bar(at(0, -0.13), at(0, -0.3), 0.1, 0.1, colours.ties);
      break;
    case 'trough': {
      // A rib under the channel and up both of its sides.
      const { half, floor, rim } = TROUGH;
      const out = half + 0.14;
      painted.bar(at(-out, floor - 0.1), at(out, floor - 0.1), 0.14, 0.12, colours.ties, up);
      for (const side of [-out, out]) {
        painted.bar(at(side, floor - 0.12), at(side, rim), 0.1, 0.14, colours.ties);
      }
      break;
    }
  }
}

/** What makes the train go or stop: a chain, brakes, or the drive of a launch. */
function machinery(
  kind: PlacedCoaster['pieces'][number]['kind'] | undefined,
  frame: TrackFrame,
  after: TrackFrame,
  count: number,
  distance: number,
  { rails, gauge, hangs }: TrackBuild,
  colours: Colours,
  { wood, metal, painted, pulses }: DeckParts,
): void {
  const { up } = frame;
  if (rails === 'trough' && kind !== 'launch' && kind !== 'lift') {
    if (kind === 'brakes') splashDown(frame, after, count, colours, { painted });
    return;
  }
  const isWooden = rails === 'layers' || rails === 'sleepers';
  if (kind === 'launch') {
    // Fins between the rails push the train along, and a glow runs the same way.
    for (const side of [-0.2, 0.2]) {
      metal.bar(beside(frame, side, -0.12), beside(after, side, -0.12), 0.06, 0.2, STEEL, up);
      pulses.bar(
        distance,
        beside(frame, side * 1.35, -0.06),
        beside(after, side * 1.35, -0.06),
        0.05,
        0.05,
        colours.launch,
        up,
      );
    }
    metal.bar(beside(frame, -0.3, -0.24), beside(frame, 0.3, -0.24), 0.3, 0.08, LAUNCH_RAIL, up);
    if (count % 2 === 0) {
      // Arrows on both sides, pointing the way that the train goes.
      for (const side of [-1, 1]) {
        const middle = beside(after, side * (gauge + 0.42), -0.05);
        for (const reach of [-0.2, 0.2]) {
          pulses.bar(
            distance,
            beside(frame, side * (gauge + 0.42) + reach, -0.05),
            middle,
            0.09,
            0.05,
            colours.launch,
            up,
          );
        }
        painted.bar(
          beside(frame, side * gauge, -0.12),
          beside(frame, side * (gauge + 0.66), -0.12),
          0.08,
          0.05,
          colours.body,
          up,
        );
      }
    }
  }
  if (kind === 'lift') {
    // The chain, with a walkway and handrail beside it for the staff.
    const inner = REACH[rails] + 0.33;
    const floor = isWooden ? wood : painted;
    const [boards, rail] = isWooden
      ? [colours.supports, colours.ties]
      : [colours.braces, colours.rails];
    metal.bar(beside(frame, 0, -0.2), beside(after, 0, -0.2), 0.1, 0.07, IRON, up);
    // Nobody could walk beside track that is the other way up.
    if (hangs) return;
    floor.bar(beside(frame, inner, -0.3), beside(after, inner, -0.3), 0.62, 0.06, boards, up);
    const edge = inner + 0.31;
    floor.bar(beside(frame, edge, 0.7), beside(after, edge, 0.7), 0.07, 0.07, rail, up);
    if (count % 2 === 0) {
      floor.bar(beside(frame, edge, -0.4), beside(frame, edge, 0.7), 0.07, 0.07, rail);
      floor.bar(
        beside(frame, rails === 'layers' ? 0.95 : 0.1, -0.42),
        beside(frame, edge + 0.04, -0.42),
        0.12,
        0.1,
        boards,
        up,
      );
    }
  }
  if (kind === 'brakes' || kind === 'station') {
    const [height, colour] = kind === 'brakes' ? [0.24, BRAKE] : [0.14, STEEL];
    for (const side of [-0.09, 0.09]) {
      metal.bar(beside(frame, side, -0.14), beside(after, side, -0.14), 0.03, height, colour, up);
    }
  }
}

/** Wide boards beside the channel, and foam on the water, where a boat comes down with a splash. */
function splashDown(
  frame: TrackFrame,
  after: TrackFrame,
  count: number,
  colours: Colours,
  { painted }: Pick<DeckParts, 'painted'>,
): void {
  const { half, water, rim } = TROUGH;
  for (const side of [-1, 1]) {
    const [low, high] = [side * (half + 0.12), side * (half + 0.62)];
    const board = (from: TrackFrame, share: number) =>
      beside(from, low + (high - low) * share, rim + 0.42 * share);
    for (const share of [0.2, 0.55, 0.9]) {
      painted.bar(board(frame, share), board(after, share), 0.3, 0.04, colours.launch, {
        x: frame.up.x - (frame.right.x * side) / 2,
        y: frame.up.y - (frame.right.y * side) / 2,
        z: frame.up.z - (frame.right.z * side) / 2,
      });
    }
    // Foam lies in patches, longer in some places than in others.
    const drift = Math.sin(count * 2.7 + side) * 0.28;
    painted.bar(
      beside(frame, side * 0.62 + drift, water + 0.012),
      beside(after, side * 0.62 + drift * 0.4, water + 0.012),
      0.2 + Math.abs(drift) * 0.5,
      0.02,
      FOAM,
      frame.up,
    );
  }
}

export function deck(
  { frames, distances, pieces: stretches }: TrackLayout,
  pieces: PlacedCoaster['pieces'],
  build: TrackBuild,
  colours: Colours,
  parts: DeckParts,
): void {
  const spacing = TIES[build.rails];
  const samples = Math.round((spacing * frames.length) / (distances.at(-1) ?? 1));
  const lit = Math.max(1, Math.round(3.4 / spacing));
  const light = REACH[build.rails] + 0.04;
  const height = build.rails === 'layers' ? -0.34 : build.rails === 'trough' ? 0.3 : -0.2;
  let [next, pieceIndex, count] = [0, 0, 0];
  frames.forEach((frame, index) => {
    const distance = distances[index] ?? 0;
    if (distance < next) return;
    next += spacing;
    count++;
    while ((stretches[pieceIndex]?.to ?? Infinity) < distance) pieceIndex++;
    const after = frames[Math.min(frames.length - 1, index + samples)] as TrackFrame;
    tie(frame, after, count, build, colours, parts);
    if (count % lit === 0) {
      // A string of lights down each side, which shows the shape of the track after dark.
      for (const side of [-light, light]) {
        parts.lights.bar(
          beside(frame, side, height),
          beside(frame, side, height + 0.14),
          0.12,
          0.12,
          colours.lights,
        );
      }
    }
    const kind = pieces[pieceIndex]?.kind;
    machinery(kind, frame, after, count, distance, build, colours, parts);
  });
}
