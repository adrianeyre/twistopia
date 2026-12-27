import { TRACK_CHECK_EVERY, groundProblem } from '../building/ground.ts';
import type { Occupancy } from '../building/occupancy.ts';
import { trackVolumes } from '../building/occupancy.ts';
import { hasStation, nameOf, trackOf } from '../building/objects.ts';
import type { PlacedCoaster } from '../building/objects.ts';
import { STEP_SECONDS } from '../calendar.ts';
import { isInversion } from './inversions.ts';
import { LIMITS } from './limits.ts';
import type { TestReport, TrackProblem, TrackRule } from './limits.ts';
import { bends, buildCircuit } from './pieces.ts';
import { NO_FIGURES, rate, withStep } from './ratings.ts';
import type { RideFigures } from './ratings.ts';
import { spaceOf, styleOf } from './styles.ts';
import type { TrainSpace } from './styles.ts';
import type { Track, TrackFrame } from './track.ts';
import { isWithin } from './track.ts';
import { carDistance, createTrain, dispatchTrain, stepTrain } from './train.ts';
import type { TrainState } from './train.ts';

const circuits = new WeakMap<PlacedCoaster, { track: Track | undefined }>();
/** The Coaster's finished circuit, or undefined while its ends do not meet. */
export function circuitOf(coaster: PlacedCoaster): Track | undefined {
  let known = circuits.get(coaster);
  if (!known) {
    known = { track: buildCircuit(trackOf(coaster), coaster.pieces, styleOf(coaster.style)) };
    circuits.set(coaster, known);
  }
  return known.track;
}

/** Joins problems of one kind that are close together, so each place is reported once. */
function gather(
  rule: TrackRule,
  places: readonly number[],
  explain: (from: number) => string,
): TrackProblem[] {
  const problems: { rule: TrackRule; from: number; to: number; explanation: string }[] = [];
  for (const place of places) {
    const last = problems.at(-1);
    if (last && place - last.to < 6) last.to = place + 1;
    else problems.push({ rule, from: place, to: place + 1, explanation: explain(place) });
  }
  return problems;
}

function trackCollisions(
  frames: readonly TrackFrame[],
  distances: readonly number[],
  closed: boolean,
  { above, below }: TrainSpace,
) {
  const places: number[] = [];
  const total = distances.at(-1) ?? 0;
  // Nearby stretches of the same track are not a collision with itself.
  const near = 12;
  for (let a = 0; a < frames.length; a += TRACK_CHECK_EVERY) {
    const here = frames[a] as TrackFrame;
    const from = distances[a] ?? 0;
    for (let b = 0; b < frames.length; b += TRACK_CHECK_EVERY) {
      const apart = Math.abs((distances[b] ?? 0) - from);
      if (apart < near || (closed && total - apart < near)) continue;
      const there = frames[b] as TrackFrame;
      const across = Math.hypot(
        here.position.x - there.position.x,
        here.position.z - there.position.z,
      );
      const up = Math.abs(here.position.y - there.position.y);
      if (across < LIMITS.trainHalfWidth * 2 + 0.3 && up < above + below) {
        places.push(from);
        break;
      }
    }
  }
  return places;
}

/** The checks that need no train. `occupancy` must leave out the Coaster itself. */
export function inspectTrack(coaster: PlacedCoaster, occupancy: Occupancy): TrackProblem[] {
  const { frames, distances, closed, length: total } = trackOf(coaster);
  const { land } = occupancy.built;
  const space = spaceOf(coaster.style);
  const problems: TrackProblem[] = [];
  if (!hasStation(coaster)) {
    problems.push({
      rule: 'missing-station',
      from: 0,
      to: Math.min(6, total),
      explanation:
        'There is no station, so nobody can get on. Remove the track and begin with a station.',
    });
  }
  if (!closed) {
    problems.push({
      rule: 'open-circuit',
      from: Math.max(0, total - 6),
      to: total,
      explanation:
        'The track does not join up. Bring its end back towards the start, then close the circuit.',
    });
  }
  problems.push(
    ...gather(
      'track-collision',
      trackCollisions(frames, distances, closed, space),
      () => 'The track is too close to another part of itself. Leave more room between them.',
    ),
  );

  const buried: number[] = [];
  const depths = new Map<number, string>();
  frames.forEach((frame, index) => {
    if (index % TRACK_CHECK_EVERY !== 0) return;
    const reason = groundProblem(land, frame, space);
    if (!reason) return;
    const place = distances[index] ?? 0;
    buried.push(place);
    depths.set(place, reason);
  });
  problems.push(
    ...gather('ground', buried, (from) => `${depths.get(from) ?? ''} Take the track higher here.`),
  );

  const blocked: number[] = [];
  const blockers = new Map<number, string>();
  frames.forEach((frame, index) => {
    if (index % TRACK_CHECK_EVERY !== 0) return;
    const blocker = trackVolumes(land, frame, space)
      .map((volume) => occupancy.blocker(volume))
      .find((found) => found !== undefined);
    if (!blocker) return;
    const place = distances[index] ?? 0;
    blocked.push(place);
    blockers.set(place, blocker.object ? nameOf(blocker.object) : 'a path');
  });
  problems.push(
    ...gather(
      'object-collision',
      blocked,
      (from) =>
        `The train would hit ${blockers.get(from) ?? 'something'}. Move it, or take the track over it.`,
    ),
  );

  const sharp = bends(frames).flatMap((bend, index) =>
    bend > 1 / LIMITS.smallestRadius ? [distances[index] ?? 0] : [],
  );
  problems.push(
    ...gather(
      'sharp-join',
      sharp,
      () =>
        'The track bends too sharply here. Use a longer piece or a gentler change of direction.',
    ),
  );
  return problems;
}

/** A test run that is under way. It is plain data, so it is saved with the park. */
export interface TestRun {
  readonly train: TrainState;
  readonly steps: number;
  readonly problems: readonly TrackProblem[];
  readonly figures: RideFigures;
  readonly finished: boolean;
}

export const startTest = (coaster: PlacedCoaster, track: Track): TestRun => ({
  train: dispatchTrain(createTrain(track, styleOf(coaster.style).train)),
  steps: 0,
  problems: [],
  figures: NO_FIGURES,
  finished: false,
});

const has = (problems: readonly TrackProblem[], rule: TrackRule, place: number) =>
  problems.some((problem) => problem.rule === rule && Math.abs(problem.from - place) < 15);

/** Moves a test run on by one step, noting anything unsafe on the way. */
export function stepTest(coaster: PlacedCoaster, track: Track, run: TestRun): TestRun {
  if (run.finished) return run;
  const design = styleOf(coaster.style).train;
  const before = run.train;
  const train = stepTrain(track, design, before, STEP_SECONDS);
  const steps = run.steps + 1;
  const problems = [...run.problems];

  const entering =
    isWithin(track.station, train.distance) && !isWithin(track.station, before.distance);
  if (entering && train.speed > LIMITS.stationSpeed) {
    problems.push({
      rule: 'station-speed',
      from: Math.max(0, track.length - 8),
      to: track.length,
      explanation: `The train reaches the station at ${kilometres(train.speed)} km/h. The limit is ${kilometres(LIMITS.stationSpeed)} km/h. Add brakes before the station.`,
    });
  }

  train.gForces.forEach(({ vertical, sideways }, car) => {
    const place = carDistance(track, design, train.distance, car);
    const felt =
      vertical > LIMITS.mostVerticalG
        ? `Riders are pressed down with ${vertical.toFixed(1)} G here. Use a gentler bend, or arrive more slowly.`
        : vertical < LIMITS.leastVerticalG
          ? `Riders are thrown up with ${vertical.toFixed(1)} G here. Make the top of the hill longer.`
          : Math.abs(sideways) > LIMITS.mostSidewaysG
            ? `Riders are pushed sideways with ${Math.abs(sideways).toFixed(1)} G here. Bank the curve more, or make it wider.`
            : undefined;
    if (felt && !has(problems, 'g-force', place)) {
      problems.push({ rule: 'g-force', from: place, to: place + 3, explanation: felt });
    }
  });

  const rolledBack = train.speed < -0.05;
  const tooLong = steps * STEP_SECONDS > LIMITS.longestTestSeconds;
  const stalled = train.stalled || rolledBack || tooLong;
  if (stalled) {
    problems.push({
      rule: 'stall',
      from: Math.max(0, train.distance - 3),
      to: train.distance + 3,
      explanation: stallReason(coaster, train.distance),
    });
  }
  const figures = withStep(run.figures, train.speed, train.gForces, STEP_SECONDS);
  return { train, steps, problems, figures, finished: stalled || train.phase === 'parked' };
}

const UPSIDE_DOWN = { loop: 'loop', corkscrew: 'corkscrew', 'barrel-roll': 'barrel roll' } as const;

/** Says why a train came to rest, and what to do about it. */
function stallReason(coaster: PlacedCoaster, distance: number): string {
  const { pieces } = trackOf(coaster);
  // A train that is too slow for a hill rolls back to the bottom, so look a little way ahead.
  const index = pieces.findIndex(({ from, to }) => distance >= from - 8 && distance <= to);
  const next = coaster.pieces.slice(index, index + 2).find(({ kind }) => isInversion(kind));
  return next && isInversion(next.kind)
    ? `The train is too slow for this ${UPSIDE_DOWN[next.kind]}. Put a taller drop or a faster launch before it.`
    : 'The train runs out of speed here. Make the next hill lower, or the first drop taller.';
}

const kilometres = (metresPerSecond: number) => Math.round(metresPerSecond * 3.6);

/** The report on track that was never safe enough for a train. */
export const failedInspection = (problems: readonly TrackProblem[]): TestReport => ({
  passed: false,
  problems,
  ratings: null,
  seconds: 0,
});

/** The report on a finished test run, with ratings if it passed. */
export function reportOf(
  coaster: PlacedCoaster,
  { problems, figures, steps }: TestRun,
): TestReport {
  const passed = problems.length === 0;
  return {
    passed,
    problems,
    ratings: passed
      ? rate(trackOf(coaster), coaster.pieces, figures, styleOf(coaster.style))
      : null,
    seconds: Math.round(steps * STEP_SECONDS),
  };
}

/** Runs every check at once. The game shows the train instead, but the rules are the same. */
export function testCoaster(coaster: PlacedCoaster, occupancy: Occupancy): TestReport {
  const problems = inspectTrack(coaster, occupancy);
  const track = circuitOf(coaster);
  if (problems.length > 0 || !track) return failedInspection(problems);
  let run = startTest(coaster, track);
  while (!run.finished) run = stepTest(coaster, track, run);
  return reportOf(coaster, run);
}
