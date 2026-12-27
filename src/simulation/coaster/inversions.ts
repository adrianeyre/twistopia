import type { TrackPiece } from '../content/schema.ts';
import { UP, add, cross, dot, length, normalise, scale, subtract } from '../vector.ts';
import type { Vector } from '../vector.ts';
import type { TrackFrame } from './track.ts';

/**
 * Pieces that take the train upside down. Each starts and ends level, facing the same way, with no
 * bend at either end, so any other piece can come before or after it.
 */
export const INVERSIONS = ['loop', 'corkscrew', 'barrel-roll'] as const;
export type InversionKind = (typeof INVERSIONS)[number];

export const isInversion = (kind: TrackPiece['kind']): kind is InversionKind =>
  (INVERSIONS as readonly string[]).includes(kind);

/** Metres between frames. */
const SPACING = 0.125;
/** How far to the side a loop comes out, so that the train clears the way in. */
const LOOP_SHIFT = 4;
/** The distance from the middle of a corkscrew out to its track. */
const CORKSCREW_RADIUS = 2.8;
/** A barrel roll goes over a low hill, which keeps riders almost weightless. */
const ROLL_HILL = 0.092;

/** Goes from 0 to 1 with no speed and no acceleration at either end. */
const ease = (t: number) => t ** 3 * (10 - 15 * t + 6 * t * t);

interface Point {
  readonly along: number;
  readonly side: number;
  readonly height: number;
  /** The way out of the seat, as a share of up and of `side`. The rest follows from the path. */
  readonly up: readonly [along: number, side: number, height: number];
}

/** A loop is tightest at the top, so that it feels the same all the way round. */
function loopPoints(metres: number, samples: number): Point[] {
  const step = metres / samples;
  let [along, height] = [0, 0];
  const pitchAt = (t: number) => Math.PI * (1 - Math.cos(Math.PI * t));
  return Array.from({ length: samples + 1 }, (_, index) => {
    const t = index / samples;
    if (index > 0) {
      const middle = pitchAt(t - 0.5 / samples);
      along += Math.cos(middle) * step;
      height += Math.sin(middle) * step;
    }
    const pitch = pitchAt(t);
    return {
      along,
      height,
      side: LOOP_SHIFT * ease(t),
      up: [-Math.sin(pitch), 0, Math.cos(pitch)],
    };
  });
}

function corkscrewPoints(reach: number, samples: number): Point[] {
  return Array.from({ length: samples + 1 }, (_, index) => {
    const t = index / samples;
    const roll = Math.PI * 2 * ease(t);
    return {
      along: reach * t,
      side: -CORKSCREW_RADIUS * Math.sin(roll),
      height: CORKSCREW_RADIUS * (1 - Math.cos(roll)),
      up: [0, Math.sin(roll), Math.cos(roll)],
    };
  });
}

function rollPoints(reach: number, samples: number): Point[] {
  return Array.from({ length: samples + 1 }, (_, index) => {
    const t = index / samples;
    const roll = Math.PI * 2 * ease(t);
    return {
      along: reach * t,
      side: 0,
      height:
        reach * ROLL_HILL * Math.sin(Math.PI * t) ** 2 * ease(Math.min(1, 3 * t * (1 - t) + 0.25)),
      up: [0, Math.sin(roll), Math.cos(roll)],
    };
  });
}

const pathLength = (points: readonly Point[]): number =>
  points.reduce((sum, point, index) => {
    const before = points[index - 1];
    if (!before) return 0;
    const [a, b, c] = [
      point.along - before.along,
      point.side - before.side,
      point.height - before.height,
    ];
    return sum + Math.hypot(a, b, c);
  }, 0);

/** Finds how far a piece must reach for its track to have the length that was asked for. */
function fitted(
  metres: number,
  samples: number,
  draw: (reach: number, samples: number) => Point[],
) {
  let [low, high] = [metres / 2, metres];
  for (let turn = 0; turn < 24; turn++) {
    const reach = (low + high) / 2;
    if (pathLength(draw(reach, 200)) > metres) high = reach;
    else low = reach;
  }
  return draw((low + high) / 2, samples);
}

/** Lays an inversion from a level frame. The first frame itself is not repeated. */
export function layInversion(from: TrackFrame, piece: TrackPiece, metres: number): TrackFrame[] {
  const samples = Math.max(16, Math.round(metres / SPACING));
  const kind = piece.kind as InversionKind;
  const points =
    kind === 'loop'
      ? loopPoints(metres, samples)
      : fitted(metres, samples, kind === 'corkscrew' ? corkscrewPoints : rollPoints);
  const calm = normalise({ x: from.forward.x, y: 0, z: from.forward.z });
  const right = scale(normalise(cross(calm, UP)), piece.turn < 0 ? -1 : 1);
  const place = (along: number, side: number, height: number): Vector =>
    add(scale(calm, along), add(scale(right, side), scale(UP, height)));
  const spots = points.map(({ along, side, height }) =>
    add(from.position, place(along, side, height)),
  );
  // Beyond either end the track is straight and level, so the bend fades out to nothing.
  const step = metres / samples;
  const spotAt = (index: number): Vector =>
    index < 0
      ? add(from.position, scale(calm, index * step))
      : (spots[index] ??
        add(spots.at(-1) as Vector, scale(calm, (index - spots.length + 1) * step)));
  // Differences over a few frames, which are smooth without blunting the curve.
  const reach = 3;
  return points.slice(1).map(({ up: [along, side, height] }, before) => {
    const index = before + 1;
    const [a, b, c] = [spotAt(index - reach), spotAt(index), spotAt(index + reach)];
    const [into, out] = [subtract(b, a), subtract(c, b)];
    const forward = normalise(subtract(c, a));
    const turn = subtract(scale(out, 1 / length(out)), scale(into, 1 / length(into)));
    const bend = scale(turn, 2 / (length(into) + length(out)));
    const wanted = place(along, side, height);
    const up = normalise(subtract(wanted, scale(forward, dot(wanted, forward))));
    return {
      position: b,
      forward,
      up,
      right: cross(forward, up),
      curvature: subtract(bend, scale(forward, dot(bend, forward))),
      calm,
    };
  });
}
