import type { DefinitionFor } from '../content/schema.ts';
import { distance, subtract } from '../vector.ts';
import type { Vector } from '../vector.ts';
import { flat, gapBetween } from './clearance.ts';
import type { Line } from './clearance.ts';
import { easedTravel, smoothstep } from './engine.ts';
import type { RideEngine } from './engine.ts';
import { GROUND, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';

type Definition = DefinitionFor<'spinner'>;
type Stage = Definition['motion']['stages'][number];

const TURN = Math.PI * 2;

/** One copy of a stage. */
interface Piece {
  readonly frame: Frame;
  /** The hinge of its arm, turned the way that the arm points. */
  readonly hinge?: Frame;
}

/** How much of all its turning the Ride has done, from 0 to 1. */
const progress = ({ duration, motion }: Definition, seconds: number): number =>
  easedTravel(seconds, duration, motion.easeSeconds) / (duration - motion.easeSeconds);

/** How high the hills are under a point. They stand still, so only the point's bearing matters. */
function hillAt({ count, height }: NonNullable<Stage['hills']>, { x, z }: Vector): number {
  return height * (0.5 - 0.5 * Math.cos(Math.atan2(x, z) * count));
}

/** Lays a board across the hills with both of its edges resting on them. */
function overHills(frame: Frame, stage: Stage): Frame {
  const { hills, radius, count } = stage;
  if (!hills) return frame;
  const half = radius * Math.sin(Math.PI / count);
  const [left, right] = [-half, half].map((across) =>
    hillAt(hills, move(frame, across, 0, 0).at),
  ) as [number, number];
  return turn(
    move(frame, 0, (left + right) / 2, 0),
    'z',
    Math.asin(Math.min(1, Math.max(-1, (right - left) / (2 * half)))),
  );
}

/** A place on an oval that has gone `laps` round it, turned by the whip that it gets at each end. */
function onOval(below: Frame, stage: Stage, laps: number, going: number): Frame {
  const { oval, radius, height } = stage;
  if (!oval) return below;
  const { straight, whip } = oval;
  const bend = Math.PI * radius;
  const half = straight + bend;
  const metres = (laps - Math.floor(laps)) * 2 * half;
  const end = Math.floor(metres / half) % 2;
  const along = metres % half;
  const onStraight = Math.min(1, along / straight);
  const onBend = Math.max(0, along - straight) / bend;
  const left = Math.exp(-3 * onStraight) * Math.cos(onStraight * Math.PI * 3);
  const swing = onBend > 0 ? smoothstep(onBend) : left * (1 - smoothstep(onStraight));
  const side = end === 0 ? 1 : -1;
  const middle = move(below, side * (straight / 2 - Math.min(along, straight)), height, 0);
  const out = move(turn(middle, 'y', (end + onBend) * Math.PI), 0, 0, -radius);
  return turn(out, 'y', radians(whip) * swing * going);
}

/** Leans a stage over, without turning it. */
function leaning(frame: Frame, { tilt }: Stage, share: number, going: number): Frame {
  if (!tilt) return frame;
  const way = share * tilt.turns * TURN;
  return turn(turn(turn(frame, 'y', way), 'x', radians(tilt.degrees) * going), 'y', -way);
}

/** Places every copy of one stage on one copy of the stage below. */
function piecesOn(
  below: Frame,
  belowIndex: number,
  stage: Stage,
  share: number,
  lifted: number,
): Piece[] {
  const { count, radius, height, arm, turns, sway, oval, lift: climb = 0 } = stage;
  return Array.from({ length: count }, (_, index) => {
    // Loose cars are never quite in step with each other.
    const phase = (belowIndex * count + index) * 2.4;
    const swing = sway ? radians(sway.degrees) * Math.sin(share * sway.times * TURN + phase) : 0;
    if (oval) {
      const place = onOval(below, stage, index / count + turns * share, lifted);
      return { frame: turn(place, 'y', swing) };
    }
    const spin = turns * share * TURN + swing;
    const place = move(turn(below, 'y', (index / count) * TURN), 0, height, -radius);
    const out = leaning(move(place, 0, climb * lifted, 0), stage, share, lifted);
    if (!arm) return { frame: turn(overHills(out, stage), 'y', spin) };
    const wave = 0.5 - 0.5 * Math.cos((arm.rises * share + (arm.waves * index) / count) * TURN);
    // Every arm is down while people get on and off.
    const lift = radians(arm.low + (arm.high - arm.low) * wave * lifted);
    const hinge = turn(out, 'x', lift);
    const end = turn(move(hinge, 0, 0, -arm.length), 'x', -lift);
    return { frame: turn(end, 'y', spin), hinge };
  });
}

/** Every copy of every stage. Copies on the same piece of the stage below are next to each other. */
function stagesAt(definition: Definition, seconds: number): Piece[][] {
  const { duration, motion } = definition;
  const share = progress(definition, seconds);
  const lifted =
    smoothstep(seconds / motion.easeSeconds) *
    smoothstep((duration - seconds) / motion.easeSeconds);
  let below: readonly Frame[] = [GROUND];
  return motion.stages.map((stage) => {
    const pieces = below.flatMap((frame, index) => piecesOn(frame, index, stage, share, lifted));
    below = pieces.map(({ frame }) => frame);
    return pieces;
  });
}

const SAMPLES_EACH_SECOND = 20;

function clearanceProblems(definition: Definition): string[] {
  const { duration, motion } = definition;
  const { inner, outer, floor } = motion.bounds;
  const problems = new Set<string>();
  const leans = motion.stages.some(({ tilt }) => tilt);
  let before = stagesAt(definition, 0);
  for (let sample = 1; sample <= duration * SAMPLES_EACH_SECOND; sample++) {
    const now = stagesAt(definition, sample / SAMPLES_EACH_SECOND);
    motion.stages.forEach(({ space, arm }, level) => {
      const pieces = now[level] as Piece[];
      const places = pieces.map(({ frame }) => frame.at);
      const old = (before[level] as Piece[]).map(({ frame }) => frame.at);
      const arms = pieces.map(
        ({ hinge, frame }): Line | undefined => hinge && [hinge.at, frame.at],
      );
      places.forEach((a, i) => {
        const was = old[i] as Vector;
        if (space) {
          const [away, awayBefore] = [Math.hypot(a.x, a.z), Math.hypot(was.x, was.z)];
          if (Math.min(away, awayBefore) - space.radius < inner) {
            problems.add('a car would touch the middle');
          }
          if (away + space.radius > outer) problems.add('a car would go over the edge');
          // The edge of a leaning car reaches lower than its middle.
          const up = (pieces[i] as Piece).frame.y.y;
          const dip = leans ? space.radius * Math.sqrt(Math.max(0, 1 - up * up)) : 0;
          if (a.y - space.below - dip < floor) problems.add('a car would touch the floor');
        }
        places.slice(i + 1).forEach((b, offset) => {
          const j = i + 1 + offset;
          // Between two moments, two things can get closer by no more than half of how far one
          // moves as seen from the other. Allowing for that proves the times in between as well.
          const drift = distance(subtract(a, b), subtract(was, old[j] as Vector)) / 2;
          if (space) {
            const apart = distance(flat(a), flat(b)) - drift > space.radius * 2;
            const over = Math.abs(a.y - b.y) - drift > space.above + space.below;
            if (!apart && !over) problems.add('two cars would touch');
          }
          const [first, second] = [arms[i], arms[j]];
          if (!arm || !first || !second) return;
          if (gapBetween(first, second) - drift < arm.radius * 2) {
            problems.add('two arms would touch');
          }
          if (!space) return;
          const body = ({ x, y, z }: Vector): Line => [
            { x, y: y - space.below, z },
            { x, y: y + space.above, z },
          ];
          const near = Math.min(gapBetween(first, body(b)), gapBetween(second, body(a)));
          if (near - drift < arm.radius + space.radius) problems.add('an arm would touch a car');
        });
      });
    });
    before = now;
  }
  return [...problems];
}

export const spinner: RideEngine<'spinner'> = {
  flow: 'together',
  interval: () => 0,
  seats: ({ motion }) =>
    motion.stages.reduce((copies, { count }) => copies * count, motion.seats.length),
  duration: ({ duration }) => duration,

  seatPose(definition, seat, seconds) {
    const { seats } = definition.motion;
    const car = stagesAt(definition, seconds).at(-1)?.[Math.floor(seat / seats.length)];
    const place = seats[seat % seats.length];
    if (!car || !place) throw new Error(`${definition.name} has no seat ${seat}`);
    return seatAt(turn(move(car.frame, place.x, place.y, place.z), 'y', radians(place.faces)));
  },

  parts(definition, seconds) {
    const stages = stagesAt(definition, seconds);
    return definition.motion.stages.flatMap(({ part, shapes, arm }, level) =>
      (stages[level] as Piece[]).flatMap(({ frame, hinge }, index) => [
        ...(arm && hinge ? [partAt(arm.part, hinge)] : []),
        ...(part ? [partAt(shapes ? `${part}-${index % shapes}` : part, frame)] : []),
      ]),
    );
  },

  problems(definition) {
    const { motion, duration } = definition;
    const problems: string[] = [];
    if (motion.easeSeconds * 2 > duration) {
      problems.push('easeSeconds leaves no time at full speed');
    }
    if (motion.stages.some(({ arm }) => arm && arm.low >= arm.high)) {
      problems.push('the arms have to rise from low to high');
    }
    if (motion.stages.some(({ hills, count, radius }) => hills && (count < 3 || radius === 0))) {
      problems.push('hills need at least three boards, set round the middle');
    }
    if (motion.stages.some(({ oval, hills, arm }) => oval && (hills || arm))) {
      problems.push('an oval cannot have hills or arms');
    }
    if (!motion.stages.at(-1)?.space)
      problems.push('the cars need a space, to prove they are clear');
    return [...problems, ...clearanceProblems(definition)];
  },
};
