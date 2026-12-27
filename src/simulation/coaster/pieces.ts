import type { TrackPiece } from '../content/schema.ts';
import { LEVEL_HEIGHT, TILE, rotationAngle, tileMiddle } from '../grid.ts';
import type { Spot } from '../grid.ts';
import { add, dot, length, normalise, scale, subtract } from '../vector.ts';
import type { Vector } from '../vector.ts';
import { isInversion, layInversion } from './inversions.ts';
import { LIMITS } from './limits.ts';
import type { CoasterStyle } from './styles.ts';
import { frameFrom, mixFrames } from './track.ts';
import type { Stretch, Track, TrackFrame } from './track.ts';

/** Six tiles, which is long enough for the whole train. */
export const STATION_LENGTH = 6 * TILE;
/** Where the middle of the front car stops. */
const STATION_STOP = 16;
/** Height of the rails above the ground or raised base that the station stands on. */
export const TRACK_BASE = 1;
/** A curve reaches its full tightness over this distance, so joins are smooth. */
export const EASING = 3;
/** Rails any closer to the ground than this need the ground dug away. */
export const LOWEST_TRACK = 0.6;
/** The deepest that track may go, in metres from the level of a new park. */
export const DEEPEST_TRACK = -12;
export const HIGHEST_TRACK = 45;
/** How near the ends must be before the editor offers to join them. */
export const CLOSING_REACH = 45;

export const SAMPLE = 0.125;
const FRAME_SPACING = 0.25;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Where the next piece begins. Angles are in radians and rates are in radians per metre. */
interface End {
  readonly position: Vector;
  readonly heading: number;
  readonly pitch: number;
  /** The slope that the last piece asked for. Easing makes the real slope arrive a little late. */
  readonly slope: number;
  readonly bank: number;
  readonly turnRate: number;
  readonly pitchRate: number;
}

export interface TrackLayout {
  readonly frames: readonly TrackFrame[];
  /** The length of track before each frame. */
  readonly distances: readonly number[];
  /** Where each piece starts and ends, in metres along the track. */
  readonly pieces: readonly Stretch[];
  readonly length: number;
  readonly closed: boolean;
  readonly end: TrackFrame;
}

const directionOf = (heading: number, pitch: number): Vector => ({
  x: -Math.sin(heading) * Math.cos(pitch),
  y: Math.sin(pitch),
  z: -Math.cos(heading) * Math.cos(pitch),
});

/** How the direction changes for each metre of track. */
const bendOf = ({ heading, pitch, turnRate, pitchRate }: End): Vector => ({
  x:
    -Math.cos(heading) * Math.cos(pitch) * turnRate +
    Math.sin(heading) * Math.sin(pitch) * pitchRate,
  y: Math.cos(pitch) * pitchRate,
  z:
    Math.sin(heading) * Math.cos(pitch) * turnRate +
    Math.cos(heading) * Math.sin(pitch) * pitchRate,
});

const frameOf = (end: End): TrackFrame =>
  frameFrom(end.position, directionOf(end.heading, end.pitch), end.bank, bendOf(end));

/** Track starts in the middle of a tile's edge, pointing along the grid. */
function startOf(spot: Spot, base: number): End {
  const middle = tileMiddle(spot);
  const heading = rotationAngle(spot.rotation);
  const forward = directionOf(heading, 0);
  return {
    position: {
      x: middle.x - (forward.x * TILE) / 2,
      y: spot.level * LEVEL_HEIGHT + base,
      z: middle.z - (forward.z * TILE) / 2,
    },
    heading,
    pitch: 0,
    slope: 0,
    bank: 0,
    turnRate: 0,
    pitchRate: 0,
  };
}

const smooth = (t: number) => t * t * (3 - 2 * t);

function lay(start: End, piece: TrackPiece, emit: (frame: TrackFrame) => void): End {
  const steps = Math.max(1, Math.round(piece.length / SAMPLE));
  const metres = piece.length / steps;
  // A right-hand turn makes the heading smaller.
  const turnRate = -radians(piece.turn) / piece.length;
  const pitchRate = (radians(piece.slope) - start.slope) / piece.length;
  let end = start;
  for (let step = 1; step <= steps; step++) {
    const rateAt = (from: number, to: number, distance: number) =>
      from + (to - from) * Math.min(1, distance / EASING);
    const before = (step - 1) * metres;
    const middle = before + metres / 2;
    const heading = end.heading + rateAt(start.turnRate, turnRate, middle) * metres;
    const pitch = end.pitch + rateAt(start.pitchRate, pitchRate, middle) * metres;
    const direction = directionOf((end.heading + heading) / 2, (end.pitch + pitch) / 2);
    end = {
      position: add(end.position, scale(direction, metres)),
      heading,
      pitch,
      slope: radians(piece.slope),
      bank: start.bank + (piece.bank - start.bank) * smooth(step / steps),
      turnRate: rateAt(start.turnRate, turnRate, before + metres),
      pitchRate: rateAt(start.pitchRate, pitchRate, before + metres),
    };
    emit(frameOf(end));
  }
  return end;
}

/** Lays a loop, corkscrew or roll after a short straight that settles the track before it. */
function layUpsideDown(start: End, piece: TrackPiece, emit: (frame: TrackFrame) => void): End {
  const settled = lay(start, { ...LEAD_IN, bank: 0 }, emit);
  const from = frameOf(settled);
  const frames = layInversion(from, piece, piece.length - EASING);
  frames.forEach(emit);
  return { ...settled, position: (frames.at(-1) ?? from).position };
}

/** A single curve that joins the two ends, matching position, direction and tightness at both. */
function closingFrames(from: TrackFrame, fromBank: number, to: TrackFrame): TrackFrame[] {
  const size = length(subtract(to.position, from.position)) * 1.05;
  const [p0, p1] = [from.position, to.position];
  const [v0, v1] = [scale(from.forward, size), scale(to.forward, size)];
  const [a0, a1] = [scale(from.curvature, size * size), scale(to.curvature, size * size)];
  const samples = Math.max(8, Math.ceil(size / SAMPLE));
  const weigh = (weights: readonly number[]) =>
    [p0, v0, a0, a1, v1, p1].reduce<Vector>(
      (sum, vector, index) => add(sum, scale(vector, weights[index] ?? 0)),
      { x: 0, y: 0, z: 0 },
    );
  return Array.from({ length: samples }, (_, index) => {
    const t = (index + 1) / samples;
    const [t2, t3, t4, t5] = [t ** 2, t ** 3, t ** 4, t ** 5];
    // The quintic Hermite curve, then its first and second derivatives.
    const position = weigh([
      1 - 10 * t3 + 15 * t4 - 6 * t5,
      t - 6 * t3 + 8 * t4 - 3 * t5,
      (t2 - 3 * t3 + 3 * t4 - t5) / 2,
      (t3 - 2 * t4 + t5) / 2,
      -4 * t3 + 7 * t4 - 3 * t5,
      10 * t3 - 15 * t4 + 6 * t5,
    ]);
    const first = weigh([
      -30 * t2 + 60 * t3 - 30 * t4,
      1 - 18 * t2 + 32 * t3 - 15 * t4,
      (2 * t - 9 * t2 + 12 * t3 - 5 * t4) / 2,
      (3 * t2 - 8 * t3 + 5 * t4) / 2,
      -12 * t2 + 28 * t3 - 15 * t4,
      30 * t2 - 60 * t3 + 30 * t4,
    ]);
    const second = weigh([
      -60 * t + 180 * t2 - 120 * t3,
      -36 * t + 96 * t2 - 60 * t3,
      (2 - 18 * t + 36 * t2 - 20 * t3) / 2,
      (6 * t - 24 * t2 + 20 * t3) / 2,
      -24 * t + 84 * t2 - 60 * t3,
      60 * t - 180 * t2 + 120 * t3,
    ]);
    const forward = normalise(first);
    const curvature = scale(
      subtract(second, scale(forward, dot(second, forward))),
      1 / dot(first, first),
    );
    return frameFrom(position, forward, fromBank * (1 - smooth(t)), curvature);
  });
}

/** Turns a list of pieces into track in the park. `base` is how high the station's rails are. */
export function layTrack(
  spot: Spot,
  pieces: readonly TrackPiece[],
  base: number = TRACK_BASE,
): TrackLayout {
  let end = startOf(spot, base);
  const first = frameOf(end);
  const frames = [first];
  const distances = [0];
  const stretches: Stretch[] = [];
  let total = 0;
  let closed = false;
  const emit = (frame: TrackFrame) => {
    total += length(subtract(frame.position, (frames.at(-1) as TrackFrame).position));
    frames.push(frame);
    distances.push(total);
  };
  for (const piece of pieces) {
    if (closed) break;
    const from = total;
    if (piece.kind === 'close') {
      closingFrames(frames.at(-1) as TrackFrame, end.bank, first).forEach(emit);
      closed = true;
    } else {
      end = isInversion(piece.kind) ? layUpsideDown(end, piece, emit) : lay(end, piece, emit);
    }
    stretches.push({ from, to: total });
  }
  return {
    frames,
    distances,
    pieces: stretches,
    length: total,
    closed,
    end: frames.at(-1) as TrackFrame,
  };
}

const NOWHERE = { from: -2, to: -1 };

/** Makes track that a train can run on, or undefined if the circuit is not closed. */
export function buildCircuit(
  layout: TrackLayout,
  pieces: readonly TrackPiece[],
  style: CoasterStyle,
): Track | undefined {
  if (!layout.closed) return undefined;
  const count = Math.max(4, Math.round(layout.length / FRAME_SPACING));
  let before = 0;
  const frames = Array.from({ length: count }, (_, index) => {
    const wanted = (index * layout.length) / count;
    while ((layout.distances[before + 1] ?? Infinity) <= wanted) before++;
    const from = layout.distances[before] ?? 0;
    const to = layout.distances[before + 1] ?? layout.length;
    const a = layout.frames[before] as TrackFrame;
    const b = layout.frames[before + 1] ?? a;
    return mixFrames(a, b, to > from ? (wanted - from) / (to - from) : 0);
  });
  const stretches = (kind: TrackPiece['kind']) =>
    pieces.flatMap((piece, index) => {
      const stretch = layout.pieces[index];
      return piece.kind === kind && stretch ? [stretch] : [];
    });
  // Pieces of the same kind in a row act as one, so nothing happens at the joins.
  const joined = (kind: TrackPiece['kind']) =>
    stretches(kind).reduce<Stretch[]>((all, stretch) => {
      const last = all.at(-1);
      if (last && stretch.from - last.to < 0.01) all[all.length - 1] = { ...last, to: stretch.to };
      else all.push(stretch);
      return all;
    }, []);
  const station = stretches('station')[0];
  return {
    length: layout.length,
    frames,
    station: station
      ? { ...station, stopAt: station.from + STATION_STOP }
      : { ...NOWHERE, stopAt: -1 },
    lifts: joined('lift').map((stretch) => ({ ...stretch, speed: style.liftSpeed })),
    brakes: joined('brakes').map((stretch) => ({ ...stretch, speed: style.brakeSpeed })),
    launches: pieces.flatMap(({ kind, speed, push }, index) => {
      const stretch = layout.pieces[index];
      if (kind !== 'launch' || !stretch) return [];
      return [
        {
          ...stretch,
          speed: speed ?? LIMITS.launchSpeed.usual,
          push: push ?? style.launchPush,
        },
      ];
    }),
  };
}

const LEAD_IN: TrackPiece = { kind: 'track', length: EASING, turn: 0, slope: 0, bank: 0 };
export const STATION_PIECE: TrackPiece = {
  kind: 'station',
  length: STATION_LENGTH,
  turn: 0,
  slope: 0,
  bank: 0,
};
export const CLOSING_PIECE: TrackPiece = { kind: 'close', length: 0, turn: 0, slope: 0, bank: 0 };

/**
 * How sharply the track bends at each frame, as 1 / radius. It also looks at the change from one
 * frame to the next, which shows up track that doubles straight back on itself.
 */
export function bends(frames: readonly TrackFrame[]): number[] {
  return frames.map(({ curvature, forward, position }, index) => {
    const next = frames[index + 1];
    if (!next) return length(curvature);
    const turned = length(subtract(next.forward, forward));
    const gap = length(subtract(next.position, position));
    // Small changes are left to the exact figure, which has no rounding noise.
    return turned > 0.2
      ? Math.max(length(curvature), turned / Math.max(gap, 0.01))
      : length(curvature);
  });
}

/** The radius of the tightest bend in a stretch of track, in metres. */
export function tightestRadius(frames: readonly TrackFrame[]): number {
  const largest = Math.max(0, ...bends(frames));
  return largest > 0 ? 1 / largest : Infinity;
}

export interface TrackFigures {
  readonly length: number;
  /** The tallest point above the ground. */
  readonly height: number;
  readonly cost: number;
  /** For each day that it is open. */
  readonly runningCost: number;
}

/** What each piece costs to build. The train is paid for with the station. */
export function pieceCosts(
  layout: TrackLayout,
  pieces: readonly TrackPiece[],
  { pennies }: CoasterStyle,
): number[] {
  let index = 0;
  return pieces.map((piece, number) => {
    const stretch = layout.pieces[number];
    if (!stretch) return 0;
    let height = 0;
    let samples = 0;
    while (index < layout.frames.length && (layout.distances[index] ?? 0) <= stretch.to) {
      // Digging a tunnel costs as much as supports of the same height.
      height += Math.abs(layout.frames[index]?.position.y ?? 0);
      samples++;
      index++;
    }
    const metres = stretch.to - stretch.from;
    const extra =
      piece.kind === 'lift'
        ? pennies.liftPerMetre
        : piece.kind === 'brakes'
          ? pennies.brakesPerMetre
          : piece.kind === 'launch'
            ? pennies.launchPerMetre
            : isInversion(piece.kind)
              ? pennies.inversionPerMetre
              : 0;
    const average = samples > 0 ? height / samples : 0;
    const track = metres * (pennies.perMetre + extra + average * pennies.perMetreOfHeight);
    const fixed =
      (piece.kind === 'station' ? pennies.station + pennies.train : 0) +
      (piece.scene ? pennies.scene : 0);
    // Whole pounds are easier to read. Rounding to pennies first means that a tiny difference in
    // the sums, from standing somewhere else in the park, never changes the price.
    return Math.round(Math.round(track + fixed) / 100) * 100;
  });
}

export function trackFigures(
  layout: TrackLayout,
  pieces: readonly TrackPiece[],
  style: CoasterStyle,
): TrackFigures {
  return {
    length: layout.length,
    height: layout.frames.reduce((top, { position }) => Math.max(top, position.y), 0),
    cost: pieceCosts(layout, pieces, style).reduce((sum, cost) => sum + cost, 0),
    runningCost: Math.round(style.runningCost.base + layout.length * style.runningCost.perMetre),
  };
}
