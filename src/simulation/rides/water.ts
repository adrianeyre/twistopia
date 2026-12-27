import type { DefinitionFor } from '../content/schema.ts';
import { distance as between } from '../vector.ts';
import { actorPoses } from './actors.ts';
import { carriedAt, closestGap, layCircuit, sharpness, strayFrom, timetable } from './circuit.ts';
import type { Circuit, Timetable } from './circuit.ts';
import { carTimes, smoothstep } from './engine.ts';
import type { CarTime, PartPose, RideEngine } from './engine.ts';
import { facing, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';

type Definition = DefinitionFor<'water'>;
type Motion = Definition['motion'];

const TURN = Math.PI * 2;
/** How fast the speed changes on calm water, in metres per second each second. */
const USUAL_CHANGE = 0.8;
/** Metres between the places where the water is looked at. */
const STEP = 0.25;
/** Seconds for one bob, more or less. A whole number of them fit into a lap. */
const BOB_SECONDS = 2.6;
/** Boats are held straight for this far on each side of the place where people get in. */
const HELD = 3;
/** Clear water that has to be left between one boat and the next. */
const CLEAR = 0.5;
const GRAVITY = 9.8;
/** How long a wave takes to rise and to sink again, in seconds, and how far down it hides. */
const WAVE = { rise: 0.22, falls: 0.55, sinks: 1.5, depth: 1.3 } as const;

/** Everything about a channel that stays the same. It is worked out once for each definition. */
export interface Channel {
  readonly circuit: Circuit;
  readonly table: Timetable;
  readonly lap: number;
  /** From 0 where a boat is carried or falling, to 1 where it floats freely. */
  floats(distance: number): number;
  /** How much of its free water a boat has crossed, from 0 to 1. */
  freed(distance: number): number;
  /** Which of the stretches between corners a place is on. */
  stretch(distance: number): Motion['course'][number];
}

const known = new WeakMap<Motion, Channel>();

export function channelOf(motion: Motion): Channel {
  let channel = known.get(motion);
  if (!channel) {
    channel = digChannel(motion);
    known.set(motion, channel);
  }
  return channel;
}

function digChannel(motion: Motion): Channel {
  const { course, interval, boats, boarding } = motion;
  const circuit = layCircuit(course);
  const lap = interval * boats;
  const stretch = (distance: number) => {
    const place = ((distance % circuit.length) + circuit.length) % circuit.length;
    let index = 0;
    circuit.bends.forEach((bend, at) => {
      if (bend.distance <= place) index = at;
    });
    return course[index] as Motion['course'][number];
  };
  const table = timetable(
    circuit.length,
    {
      speed: (distance) => stretch(distance).speed,
      change: (distance) => stretch(distance).change ?? USUAL_CHANGE,
      ends: 0,
    },
    lap - boarding,
  );
  const count = Math.ceil(circuit.length / STEP);
  const size = circuit.length / count;
  const isFree = Array.from({ length: count }, (_, index) => {
    const slope = Math.abs(circuit.at(index * size).forward.y);
    return stretch(index * size).lift || slope > 0.12 ? 0 : 1;
  });
  // Blurred, so that a boat settles on to a lift and never drops on to it.
  const spread = Math.round(1.6 / size);
  const calm = isFree.map((_, index) => {
    let sum = 0;
    for (let away = -spread; away <= spread; away++) {
      sum += isFree[(index + away + count) % count] as number;
    }
    return smoothstep((sum / (spread * 2 + 1) - 0.5) * 2);
  });
  const read = (list: readonly number[], distance: number) => {
    const place = (((distance / size) % count) + count) % count;
    const index = Math.floor(place);
    const [a, b] = [list[index] as number, list[(index + 1) % count] as number];
    return a + (b - a) * (place - index);
  };
  const crossed = [0];
  for (let index = 0; index < count; index++) {
    const place = (index + 0.5) * size;
    const isHeld = smoothstep((Math.min(place, circuit.length - place) - HELD) / HELD);
    crossed.push((crossed[index] as number) + read(calm, place) * isHeld);
  }
  const whole = crossed[count] as number;
  return {
    circuit,
    table,
    lap,
    floats: (distance) => read(calm, distance),
    freed: (distance) => {
      const place = Math.min(count, Math.max(0, distance / size));
      const index = Math.min(count - 1, Math.floor(place));
      const [a, b] = [crossed[index] as number, crossed[index + 1] as number];
      return (a + (b - a) * (place - index)) / whole;
    },
    stretch,
  };
}

/** A number from 0 to 1 that is always the same for the same trip. */
function chance(trip: number, which: number): number {
  let mixed = Math.imul(trip * 97 + which * 1013 + 11, 0x9e3779b1);
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x85ebca6b);
  return ((mixed ^ (mixed >>> 13)) >>> 0) / 4294967296;
}

/**
 * Where the water has taken a free boat: how far it has turned, and how far it is to one side, from
 * -1 to 1. It begins and ends straight and in the middle, whatever happens on the way.
 */
export function drifted(motion: Motion, trip: number, freed: number) {
  const { drift } = motion;
  if (!drift) return { angle: 0, aside: 0 };
  const whole = Math.round((chance(trip, 0) * 2 - 1) * (drift.turns + 0.49));
  let [sway, aside] = [0, 0];
  for (let wave = 1; wave <= 3; wave++) {
    // More waves for later ones, and never a whole number of the same length.
    const swing = Math.sin(Math.PI * freed * (wave * 2 + Math.floor(chance(trip, wave) * 3)));
    sway += (swing * (chance(trip, wave + 4) * 2 - 1)) / wave;
    aside += (swing * (chance(trip, wave + 8) * 2 - 1)) / (wave * 2);
  }
  return { angle: whole * TURN * freed + radians(drift.sway) * sway, aside };
}

/** How high the waves lift the water at a place. It is 0 wherever the water is calm. */
export function swellAt(motion: Motion, x: number, z: number, seconds: number): number {
  const { swell } = motion;
  if (!swell) return 0;
  const [dx, dz] = [x - swell.x, z - swell.z];
  const share = (Math.hypot(dx, dz) - swell.inner) / (swell.outer - swell.inner);
  if (share <= 0 || share >= 1) return 0;
  const angle = Math.atan2(-dz, dx) * swell.crests - (seconds / swell.period) * TURN;
  return swell.height * smoothstep(Math.min(share, 1 - share) * 2.4) * Math.sin(angle);
}

/** Lifts a boat on to the waves, and leans it the way that the water under it does. */
function ride(motion: Motion, frame: Frame, seconds: number): Frame {
  if (!motion.swell) return frame;
  const { length, width } = motion.boat;
  const under = (right: number, back: number) => {
    const { x, z } = move(frame, right, 0, back).at;
    return swellAt(motion, x, z, seconds);
  };
  const [bow, stern] = [under(0, -length * 0.4), under(0, length * 0.4)];
  const [left, right] = [under(-width * 0.4, 0), under(width * 0.4, 0)];
  const lifted = {
    ...frame,
    at: { ...frame.at, y: frame.at.y + (bow + stern + left + right) / 4 },
  };
  const pitched = turn(lifted, 'x', Math.atan2(bow - stern, length * 0.8));
  return turn(pitched, 'z', Math.atan2(right - left, width * 0.8));
}

/** Boats keep their own ways round, so that the whole Ride can repeat after every lap. */
const tripOf = ({ boats }: Motion, run: number) => ((run % boats) + boats) % boats;

/** The top of the water in the middle of a boat that set off `seconds` ago. */
export function boatAt(motion: Motion, seconds: number, run: number): Frame {
  const { circuit, table, lap, floats, freed } = channelOf(motion);
  const { boat, halfWidth } = motion;
  const distance = table.at(seconds);
  const trip = tripOf(motion, run);
  const free = floats(distance);
  const { angle, aside } = drifted(motion, trip, freed(distance));
  // Bobbing never stops, and it is back where it began after a lap.
  const beat = (Math.round(lap / BOB_SECONDS) * seconds * TURN) / lap;
  const slower = (Math.round(lap / BOB_SECONDS / 1.6) * seconds * TURN) / lap;
  const room = Math.max(0, halfWidth - boat.width / 2 - 0.12);
  let frame = ride(motion, carriedAt(circuit, distance, boat.length * 0.6), seconds);
  frame = move(frame, aside * room, Math.sin(beat) * boat.bob * free, 0);
  frame = turn(frame, 'z', radians(boat.rock) * Math.sin(slower + trip) * free);
  frame = turn(frame, 'x', radians(boat.rock) * 0.6 * Math.sin(beat + 1.1) * free);
  return angle ? turn(frame, 'y', angle) : frame;
}

/** Every boat of the Ride at one moment. */
const boatTimes = (motion: Motion, seconds: number) =>
  carTimes(seconds, { ...motion, cars: motion.boats });

/** Drops thrown up as a boat lands, and the wave that it pushes out in front. */
function splash(
  motion: Motion,
  times: readonly CarTime[],
  { at, strength, drops }: Motion['splashes'][number],
  number: number,
): PartPose[] {
  const { circuit, table } = channelOf(motion);
  const { boat } = motion;
  const place = (circuit.bends[at] as { distance: number }).distance;
  const lands = table.when(place - boat.length / 3);
  const hit = times.find(({ seconds }) => seconds >= lands && seconds < lands + 3);
  const since = hit ? hit.seconds - lands : 0;
  const waiting = circuit.frame(place);
  const parts: PartPose[] = [];
  const level = waiting.at.y;

  const { rise, falls, sinks, depth } = WAVE;
  const shown = hit
    ? smoothstep(since / rise) * (1 - smoothstep((since - falls) / (sinks - falls)))
    : 0;
  const bow = hit ? circuit.frame(table.at(hit.seconds) + boat.length * 0.35) : waiting;
  parts.push(
    partAt('wave', move({ ...bow, at: { ...bow.at, y: level } }, 0, (shown - 1) * depth, 0)),
  );

  for (let drop = 0; drop < drops; drop++) {
    const roll = (which: number) => chance(drop * 7 + number * 131, which);
    // They leave the bow one after another while it pushes through the water.
    const leaves = roll(0) * 0.45;
    const time = since - leaves;
    const side = drop % 2 ? 1 : -1;
    const from = hit
      ? circuit.frame(table.at(lands + leaves) + boat.length * (0.45 - roll(1) * 0.4))
      : waiting;
    const up = strength * (0.45 + 0.55 * roll(2));
    const out = side * (boat.width * 0.42 + Math.max(0, time) * (0.5 + roll(3) * 1.9));
    const along = Math.max(0, time) * (0.6 + roll(4) * 2);
    const height = hit && time > 0 ? up * time - (GRAVITY * time ** 2) / 2 : -1;
    const spot = move({ ...from, at: { ...from.at, y: level } }, out, 0, -along);
    parts.push({
      part: `spray-${drop % 3}`,
      position: {
        x: height > -0.6 ? spot.at.x : waiting.at.x,
        // Under the water, where nobody sees it until the next boat.
        y: level + Math.max(-0.6, height),
        z: height > -0.6 ? spot.at.z : waiting.at.z,
      },
      yaw: roll(5) * TURN + time * 2,
      roll: time * (roll(6) - 0.5) * 3,
    });
  }
  return parts;
}

/** Foam rides on the water all the way round, and goes under wherever a belt takes over. */
function foamOn(motion: Motion, seconds: number): PartPose[] {
  const { circuit, lap, stretch } = channelOf(motion);
  const { foam, halfWidth } = motion;
  return Array.from({ length: foam }, (_, patch) => {
    const distance = ((patch + chance(patch, 3) * 0.7) / foam + seconds / lap) * circuit.length;
    const frame = circuit.frame(distance);
    const isHidden = stretch(distance).lift;
    const wander = Math.sin((distance / circuit.length) * TURN * 5 + patch * 2.1);
    const spot = move(frame, wander * (halfWidth - 0.45), isHidden ? -0.8 : 0.012, 0);
    return partAt(
      `foam-${patch % 2}`,
      move(spot, 0, swellAt(motion, spot.at.x, spot.at.z, seconds), 0),
    );
  });
}

/** The ring of waves turns as one. It looks the same again each time that a crest has gone by. */
function swellOn({ swell, course }: Motion, seconds: number): PartPose[] {
  if (!swell) return [];
  const { x, z, crests, period } = swell;
  const y = (course[0] as Motion['course'][number]).y;
  const yaw = (((seconds / period) % crests) / crests) * TURN;
  return [{ part: 'swell', position: { x, y, z }, yaw, roll: 0 }];
}

export const water: RideEngine<'water'> = {
  flow: 'by-car',
  interval: ({ motion }) => motion.interval,
  seats: ({ motion }) => motion.boat.seats.length,
  cars: ({ motion }) => motion.boats,
  boarding: ({ motion }) => motion.boarding,
  duration: ({ motion }) => motion.interval * motion.boats - motion.boarding,

  seatPose({ motion, name }, seat, seconds, live) {
    const place = motion.boat.seats[seat];
    if (!place) throw new Error(`${name} has no seat ${seat}`);
    const boat = boatAt(motion, seconds, live?.run ?? 0);
    return seatAt(turn(move(boat, place.x, place.y, place.z), 'y', radians(place.faces)));
  },

  parts({ motion }, seconds) {
    const times = boatTimes(motion, seconds);
    return [
      ...times.map(({ car, run, seconds: since }) =>
        partAt(`boat-${car % motion.boat.shapes}`, boatAt(motion, since, run)),
      ),
      ...motion.splashes.flatMap((each, number) => splash(motion, times, each, number)),
      ...foamOn(motion, seconds),
      ...swellOn(motion, seconds),
      ...(motion.scenes ?? []).flatMap((actor) => actorPoses(actor, seconds)),
    ];
  },

  problems({ motion, size, duration, height }) {
    const problems = new Set<string>();
    const { circuit, table, lap, floats } = channelOf(motion);
    const { boat, course, halfWidth, interval, splashes, scenes = [] } = motion;
    course.forEach(({ radius }, index) => {
      const bend = circuit.bends[index];
      if (bend && bend.radius < radius * 0.99) {
        problems.add(`there is no room for the bend at corner ${index}`);
      }
    });
    if (circuit.bends[0]?.radius !== Infinity) problems.add('boats must wait on a straight');
    if (Math.abs(table.duration - duration) > 1) {
      problems.add(`the duration should be ${Math.round(table.duration)}`);
    }
    const pace = timetable(circuit.length, {
      speed: (distance) => channelOf(motion).stretch(distance).speed,
      change: (distance) => channelOf(motion).stretch(distance).change ?? USUAL_CHANGE,
      ends: 0,
    }).duration;
    if (Math.abs(pace / table.duration - 1) > 0.15) {
      problems.add(
        `at these speeds a lap lasts ${pace.toFixed(1)} s, not ${table.duration.toFixed(1)}`,
      );
    }
    const gap = closestGap(circuit.length, table, { interval, lap });
    if (gap < boat.length + CLEAR) problems.add(`boats come within ${gap.toFixed(1)} m`);

    const places = Array.from({ length: Math.ceil(circuit.length / 0.5) }, (_, index) => index / 2);
    const middles = places.map((place) => circuit.at(place).position);
    places.forEach((place, index) => {
      const { x, y, z } = middles[index] as { x: number; y: number; z: number };
      if (
        Math.abs(x) + halfWidth > (size.width * 3) / 2 ||
        Math.abs(z) + halfWidth > (size.depth * 3) / 2
      ) {
        problems.add('the channel leaves its own space');
      }
      if (y < 0.35) problems.add('the water would be under the ground');
      if (y + 1.6 > height) problems.add('riders would be higher than the Ride');
      if (sharpness(circuit, place) > 0.7) problems.add('a bend is too sharp');
      // Where the channel comes back beside itself, or passes over itself.
      for (let other = index + 1; other < middles.length; other++) {
        const apart = (other - index) / 2;
        if (Math.min(apart, circuit.length - apart) < halfWidth * 4) continue;
        const there = middles[other] as { x: number; y: number; z: number };
        const isClear =
          Math.hypot(there.x - x, there.z - z) > halfWidth * 2 + 0.3 || Math.abs(there.y - y) > 3;
        if (!isClear) problems.add('the channel runs into itself');
      }
    });
    // A long boat swings out at both ends on a bend.
    if (!boat.round) {
      for (const place of places) {
        const frame = carriedAt(circuit, place, boat.length * 0.6);
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ] as const) {
          const corner = move(frame, (x * boat.width) / 2, 0, (z * boat.length) / 2).at;
          if (strayFrom(circuit, corner, place, boat.length) > halfWidth) {
            problems.add('a boat would touch the side of its channel');
          }
        }
      }
    } else if (boat.width / 2 > halfWidth) problems.add('a boat is wider than its channel');
    if (motion.swell) {
      const { x, z, inner, outer, period } = motion.swell;
      const beats = interval / period;
      if (outer <= inner) problems.add('the ring of waves has no width');
      if (Math.abs(beats - Math.round(beats)) > 1e-6) {
        problems.add('the interval must be a whole number of waves');
      }
      const { position } = circuit.at(0);
      if (Math.hypot(position.x - x, position.z - z) < outer + boat.length / 2) {
        problems.add('boats must wait on calm water');
      }
      if (course.some(({ y }) => y !== course[0]?.y)) problems.add('a ring of waves must be level');
    }
    for (const { at } of splashes) {
      const bend = circuit.bends[at];
      if (!bend) problems.add(`there is no corner ${at} to splash at`);
      else if (floats(bend.distance + 3) < 0.5) problems.add('a splash is not on open water');
      else if (table.when(bend.distance) + 3 > table.duration) {
        problems.add('a splash is too near the station');
      }
    }
    const later = scenes.flatMap((actor) => actorPoses(actor, lap));
    for (const [index, now] of scenes.flatMap((actor) => actorPoses(actor, 0)).entries()) {
      const then = later[index] ?? now;
      const turned = Math.max(
        ...(['yaw', 'pitch', 'roll'] as const).map((angle) =>
          Math.abs(Math.sin(((now[angle] ?? 0) - (then[angle] ?? 0)) / 2)),
        ),
      );
      if (between(now.position, then.position) > 0.01 || turned > 0.01) {
        problems.add(`${now.part} is not back in its place after ${lap} seconds`);
      }
    }
    return [...problems];
  },
};

/** The way that the channel runs at one place, for whoever draws it. */
export const channelFrame = (motion: Motion, distance: number): Frame => {
  const { position, forward } = channelOf(motion).circuit.at(distance);
  return facing(position, forward);
};
