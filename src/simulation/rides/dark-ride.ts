import type { DefinitionFor } from '../content/schema.ts';
import { actorPoses, actorProblems } from './actors.ts';
import { carTimes, easedTravel, smoothstep } from './engine.ts';
import type { PartPose, RideEngine } from './engine.ts';
import { facing, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';
import { lineThrough } from './line.ts';
import type { Line } from './line.ts';
import { slantedWalls, wallDistance, wallsOf } from './walls.ts';

type Definition = DefinitionFor<'dark-ride'>;
type Scene = Definition['motion']['scenes'][number];

/** Metres over which a car changes speed, or turns to and from a scene. */
const CHANGE = 1.4;
/** Metres between the points that times are worked out for. */
const PIECE = 0.05;
/** Swing doors begin to open this far in front of a car. */
const DOOR_AHEAD = 1.1;
const DOOR_OPENS = 84;
/** Space to leave round a car. */
const CLEARANCE = 0.12;

interface Course {
  readonly line: Line;
  readonly seconds: number;
  /** Metres along the track after some seconds. */
  distanceAt(seconds: number): number;
  /** Seconds taken to get somewhere. */
  secondsTo(distance: number): number;
}

/** From 0 outside a scene to 1 well inside it. */
function share({ at, until }: Scene, distance: number): number {
  const change = Math.min(CHANGE, (until - at) / 2);
  return smoothstep((distance - at) / change) * smoothstep((until - distance) / change);
}

const courseOf = (() => {
  const known = new WeakMap<Definition, Course>();
  return (definition: Definition): Course => {
    let course = known.get(definition);
    if (!course) known.set(definition, (course = plan(definition)));
    return course;
  };
})();

/** Works out where a car is at any time. It covers the loop in exactly one lap, less boarding. */
function plan({ motion }: Definition): Course {
  const { track, bend, rail, cars, interval, boarding, easeSeconds, scenes } = motion;
  const line = lineThrough(
    track.map(([x, z]) => ({ x, y: rail, z })),
    bend,
    true,
  );
  const seconds = cars * interval - boarding;
  const pieces = Math.ceil(line.length / PIECE);
  const piece = line.length / pieces;
  // Time spent on each piece at full speed. It is made to fit the lap afterwards.
  const spent = [0];
  for (let index = 0; index < pieces; index++) {
    const middle = (index + 0.5) * piece;
    let pace = 1;
    for (const scene of scenes) pace += (scene.pace - 1) * share(scene, middle);
    spent.push((spent[index] as number) + piece / Math.max(0.05, pace));
  }
  const total = spent.at(-1) as number;
  const travel = seconds - easeSeconds;
  const at = (time: number) => (easedTravel(time, seconds, easeSeconds) / travel) * total;
  const distanceAt = (time: number): number => {
    const wanted = at(time);
    let [low, high] = [0, pieces];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if ((spent[middle] as number) <= wanted) low = middle;
      else high = middle;
    }
    const [from, to] = [spent[low] as number, spent[high] as number];
    return (low + Math.min(1, (wanted - from) / (to - from))) * piece;
  };
  return {
    line,
    seconds,
    distanceAt,
    secondsTo(distance) {
      let [low, high] = [0, seconds];
      for (let step = 0; step < 40; step++) {
        const middle = (low + high) / 2;
        if (distanceAt(middle) < distance) low = middle;
        else high = middle;
      }
      return (low + high) / 2;
    },
  };
}

/** Where a car is, and which way it is turned. */
export function carFrame(definition: Definition, seconds: number): Frame {
  const { line, distanceAt } = courseOf(definition);
  const { bumps, scenes } = definition.motion;
  const distance = distanceAt(seconds);
  const { position, forward } = line.at(distance);
  let frame = facing(position, forward);
  for (const scene of scenes) {
    const amount = share(scene, distance);
    if (amount === 0) continue;
    const { look, spins = 0, at, until } = scene;
    if (look) {
      const [x, z] = [look[0] - position.x, look[1] - position.z];
      const angle = Math.atan2(forward.z * x - forward.x * z, forward.x * x + forward.z * z);
      frame = turn(frame, 'y', angle * amount);
    }
    if (spins) {
      frame = turn(frame, 'y', spins * Math.PI * 2 * smoothstep((distance - at) / (until - at)));
    }
  }
  if (!bumps) return frame;
  // The platform is level, so the bumps begin after it and end before it.
  const rough = smoothstep((distance - 2) / 2) * smoothstep((line.length - 2 - distance) / 2);
  const wave = (distance / bumps.every) * Math.PI * 2;
  frame = move(frame, 0, bumps.rise * rough * Math.sin(wave) ** 2, 0);
  frame = turn(frame, 'z', radians(bumps.rock) * rough * Math.sin(wave * 0.5));
  return turn(frame, 'x', radians(bumps.rock) * 0.5 * rough * Math.sin(wave * 0.8 + 1));
}

const carsOf = ({ motion }: Definition, seconds: number) => carTimes(seconds, motion);

/** Seconds since a car last arrived at a scene. It begins again for each car. */
export function sceneSeconds(definition: Definition, scene: Scene, seconds: number): number {
  const { interval } = definition.motion;
  const since = (seconds - courseOf(definition).secondsTo(scene.at)) % interval;
  return since < 0 ? since + interval : since;
}

function doorParts(definition: Definition, seconds: number): PartPose[] {
  const { doors, car } = definition.motion;
  if (doors.length === 0) return [];
  const { line, distanceAt } = courseOf(definition);
  const cars = carsOf(definition, seconds).map((each) => distanceAt(each.seconds));
  return doors.flatMap(({ at, width }) => {
    let open = 0;
    for (const distance of cars) {
      // How far the car's nose still has to go, and how far its tail is past the open leaves.
      const nose = at - car.length / 2 - distance;
      const tail = distance - car.length / 2 - at - width / 2;
      open = Math.max(
        open,
        smoothstep((DOOR_AHEAD - nose) / (DOOR_AHEAD - 0.2)) * smoothstep(1 - (tail - 0.1) / 1.2),
      );
    }
    const { position, forward } = line.at(at);
    const frame = facing({ ...position, y: 0 }, forward);
    return [-1, 1].map((side) =>
      partAt(
        side < 0 ? 'door-left' : 'door-right',
        turn(move(frame, (side * width) / 2, 0, 0), 'y', -side * radians(DOOR_OPENS) * open),
      ),
    );
  });
}

export const darkRide: RideEngine<'dark-ride'> = {
  flow: 'by-car',
  interval: ({ motion }) => motion.interval,
  seats: ({ motion }) => motion.seats.length,
  cars: ({ motion }) => motion.cars,
  boarding: ({ motion }) => motion.boarding,
  duration: ({ motion }) => motion.interval * motion.cars - motion.boarding,

  seatPose(definition, seat, seconds) {
    const place = definition.motion.seats[seat];
    if (!place) throw new Error(`${definition.name} has no seat ${seat}`);
    return seatAt(move(carFrame(definition, seconds), place.x, place.y, place.z));
  },

  parts(definition, seconds) {
    return [
      ...carsOf(definition, seconds).map((each) =>
        partAt('car', carFrame(definition, each.seconds)),
      ),
      ...doorParts(definition, seconds),
      ...definition.motion.scenes.flatMap((scene) => {
        const since = sceneSeconds(definition, scene, seconds);
        return scene.actors.flatMap((actor) => actorPoses(actor, since));
      }),
    ];
  },

  walls: ({ motion }) => wallsOf(motion),

  problems(definition) {
    const { motion } = definition;
    const { car, interval, cars, scenes, doors } = motion;
    const { line, seconds, distanceAt } = courseOf(definition);
    const problems = slantedWalls(motion.walls);
    scenes.forEach(({ name, at, until, actors }, index) => {
      const next = scenes[index + 1]?.at ?? line.length;
      if (at >= until || until > next) problems.push(`${name} is not in its place along the track`);
      problems.push(...actors.flatMap((actor) => actorProblems(actor, interval, name)));
    });
    for (const { at } of doors) {
      if (at + 1 > line.length) problems.push('a door is not on the track');
    }
    const blocks = wallsOf(motion);
    const step = 0.1;
    for (let time = 0; time < seconds; time += step) {
      if ((distanceAt(time + step) - distanceAt(time)) / step > 3.5) {
        return [...problems, 'cars go too fast for a dark ride'];
      }
      const { at, x, z } = carFrame(definition, time);
      for (const across of [-1, -0.5, 0, 0.5, 1]) {
        for (const along of [-1, -0.5, 0, 0.5, 1]) {
          const [wide, long] = [(across * car.width) / 2, (along * car.length) / 2];
          const [px, pz] = [at.x + x.x * wide + z.x * long, at.z + x.z * wide + z.z * long];
          const near = blocks.find((block) => wallDistance(block, px, pz) < CLEARANCE);
          if (near) {
            const metres = distanceAt(time).toFixed(1);
            return [
              ...problems,
              `a car would touch the wall at ${near.x}, ${near.z}, ${metres} m along`,
            ];
          }
        }
      }
    }
    // Cars turn, so each needs the space of a circle round it.
    const apart = Math.hypot(car.width, car.length);
    for (let time = 0; time < interval; time += step) {
      const places = carTimes(time, motion).map((each) => carFrame(definition, each.seconds).at);
      for (let a = 0; a < cars; a++) {
        for (let b = a + 1; b < cars; b++) {
          const [one, two] = [places[a] as Frame['at'], places[b] as Frame['at']];
          if (Math.hypot(one.x - two.x, one.z - two.z) < apart) {
            return [...problems, 'two cars would touch'];
          }
        }
      }
    }
    return problems;
  },
};
