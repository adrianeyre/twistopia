import { STEP_SECONDS } from '../calendar.ts';
import type { DefinitionFor, DrivingMotion } from '../content/schema.ts';
import { actorPoses, actorProblems } from './actors.ts';
import { endsOf, gapBetween, separate } from './bumping.ts';
import type { Body, Bumper } from './bumping.ts';
import { cornerReach, courseOf, wrapAngle, wrapMetres } from './course.ts';
import type { Course } from './course.ts';
import { smoothstep } from './engine.ts';
import type { DrivenCar, PartPose, RideEngine, RideLive, Steering } from './engine.ts';
import { GROUND, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';

type Definition = DefinitionFor<'driving'>;
type Ground<K extends DrivingMotion['ground']['kind']> = Extract<
  DrivingMotion['ground'],
  { kind: K }
>;
type Avatar = { readonly seat: number; readonly steering: Steering } | undefined;
/** A car while it is being moved on by one step. */
type Moving = { -readonly [K in keyof DrivenCar]: DrivenCar[K] } & Body;

const DT = STEP_SECONDS;
/** Every car stands still for this long before the end. */
const STILL = 1;
/** How fast a driver can turn the wheel, from the middle to one side, in shares of that a second. */
const WHEEL_SPEED = 7;
/** How far the front wheels, and the wheel in the driver's hands, turn at most. */
const FRONT_WHEELS = 0.45;
const DRIVERS_WHEEL = 1.6;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const approach = (from: number, to: number, by: number) => from + clamp(to - from, -by, by);
/** Spreads one plan out into several unrelated numbers from 0 to 1. */
const facet = (mood: number, which: number) => (mood * which) % 1;

const bumperOf = ({ motion: { car } }: Definition): Bumper => ({
  half: (car.length - car.width) / 2,
  radius: car.width / 2,
});

const ownerOf = ({ motion }: Definition, seat: number) =>
  Math.floor(seat / motion.car.seats.length);

/** The cars that have somebody at the wheel. */
function driversOf(definition: Definition, taken: readonly number[]): ReadonlySet<number> {
  const each = definition.motion.car.seats.length;
  return new Set(taken.filter((seat) => seat % each === 0).map((seat) => seat / each));
}

const standing = { speed: 0, pushX: 0, pushZ: 0, steer: 0, mood: 0 };

// Where cars begin

/** The marks on a course, as metres past the end of its first side. The front one is first. */
const marksOf = ({ grid }: Ground<'course'>): number[] =>
  Array.from({ length: grid.cars }, (_, index) => -(grid.first + index * grid.apart));

/** A place on a course, `right` of the middle of the road. */
function besideCourse(course: Course, metres: number, right: number) {
  const { x, z, heading } = course.at(metres);
  return { x: x + Math.cos(heading) * right, z: z - Math.sin(heading) * right, heading };
}

const firstMarks = (() => {
  const known = new WeakMap<Definition, readonly DrivenCar[]>();
  return (definition: Definition): readonly DrivenCar[] => {
    let cars = known.get(definition);
    if (!cars) {
      const { ground } = definition.motion;
      cars =
        ground.kind === 'arena'
          ? ground.marks.map(({ x, z, faces }) => ({
              ...standing,
              ...{ x, z, heading: radians(faces), progress: 0 },
            }))
          : marksOf(ground).map((progress) => ({
              ...standing,
              ...besideCourse(courseOf(ground), progress, ground.grid.right),
              progress,
            }));
      known.set(definition, cars);
    }
    return cars;
  };
})();

// Bumps

/** Gives a car a push, and takes away some of the speed that it hit with. */
function knock(car: Moving, x: number, z: number, by: number, strength: number): void {
  car.pushX += x * by;
  car.pushZ += z * by;
  const into = Math.sin(car.heading) * x + Math.cos(car.heading) * z;
  if (strength > 0.4 && Math.abs(into) > 0.3) car.speed *= 0.55;
}

const velocityOf = ({ speed, heading, pushX, pushZ }: Moving) => ({
  x: pushX - Math.sin(heading) * speed,
  z: pushZ - Math.cos(heading) * speed,
});

/** Works out what happens to cars that touch and are still coming together. */
function bump(cars: readonly Moving[], { half, radius }: Bumper, bounce: number): void {
  cars.forEach((a, i) => {
    for (const b of cars.slice(i + 1)) {
      if (Math.hypot(a.x - b.x, a.z - b.z) > 2 * (half + radius) + 0.05) continue;
      const { distance, x, z } = gapBetween(a, b, half);
      if (distance > 2 * radius + 0.03 || (a.fixed && b.fixed)) continue;
      const [va, vb] = [velocityOf(a), velocityOf(b)];
      const closing = (vb.x - va.x) * x + (vb.z - va.z) * z;
      if (closing <= 0) continue;
      const push = (closing * (1 + bounce)) / (a.fixed || b.fixed ? 1 : 2);
      if (!a.fixed) knock(a, x, z, push, closing);
      if (!b.fixed) knock(b, -x, -z, push, closing);
    }
  });
}

/** Moves a car by its own speed and by whatever has bumped it. */
function coast(car: Moving, fade: number): void {
  const { x, z } = velocityOf(car);
  car.x += x * DT;
  car.z += z * DT;
  const left = Math.exp(-fade * DT);
  car.pushX *= left;
  car.pushZ *= left;
}

/** Tiny pushes are dropped, and 0 is never below 0, so that a saved car is the same car. */
const settle = (car: Moving): DrivenCar => {
  const tidy = (value: number) => (Math.abs(value) < 1e-6 ? 0 : value);
  return {
    x: car.x,
    z: car.z,
    heading: car.heading,
    speed: tidy(car.speed),
    pushX: tidy(car.pushX),
    pushZ: tidy(car.pushZ),
    progress: car.progress,
    steer: tidy(car.steer),
    mood: car.mood,
  };
};

// An open floor

/** Seconds over which the power fades away at the end. */
const FADE = 4;
/** How hard cars spring apart, and how soon a push wears off, unless the ground says otherwise. */
const BOUNCE = 0.75;
const WEARS_OFF = 2.4;

/** How far a round end of a car is outside the walls, and the way back in. */
function outside(ground: Ground<'arena'>, radius: number, x: number, z: number) {
  const corner = Math.max(0, ground.corner - radius);
  const [flatX, flatZ] = [
    Math.abs(x) - (ground.halfWidth - radius - corner),
    Math.abs(z) - (ground.halfDepth - radius - corner),
  ];
  const [signX, signZ] = [x < 0 ? 1 : -1, z < 0 ? 1 : -1];
  if (flatX > 0 && flatZ > 0) {
    const size = Math.hypot(flatX, flatZ);
    return { depth: size - corner, x: (signX * flatX) / size, z: (signZ * flatZ) / size };
  }
  return flatX > flatZ
    ? { depth: flatX - corner, x: signX, z: 0 }
    : { depth: flatZ - corner, x: 0, z: signZ };
}

/** Where a Visitor wants to go: after somebody else, or to an empty corner of the floor. */
function aimOf(ground: Ground<'arena'>, cars: readonly DrivenCar[], index: number): DrivenCar {
  const own = cars[index] as DrivenCar;
  const [chase, spot] = [facet(own.mood, 7), facet(own.mood, 31)];
  const other = cars[(index + 1 + Math.floor(spot * (cars.length - 1))) % cars.length];
  if (chase < 0.6 && other) return other;
  return {
    ...own,
    x: (spot * 2 - 1) * ground.halfWidth * 0.75,
    z: (facet(own.mood, 53) * 2 - 1) * ground.halfDepth * 0.65,
  };
}

function stepArena(
  definition: Definition,
  ground: Ground<'arena'>,
  cars: readonly DrivenCar[],
  seconds: number,
  avatar: Avatar,
  taken: readonly number[],
  roll: () => number,
): DrivenCar[] {
  const { topSpeed, acceleration, turnRate } = definition.motion;
  const bumper = bumperOf(definition);
  const drivers = driversOf(definition, taken);
  const { bounce = BOUNCE, fade = WEARS_OFF } = ground;
  const power = clamp((definition.duration - STILL - seconds) / FADE, 0, 1);
  const next = cars.map((car): Moving => ({ ...car, fixed: false }));

  bump(next, bumper, bounce);
  for (const car of next) {
    for (const [x, z] of endsOf(car, bumper.half)) {
      const wall = outside(ground, bumper.radius, x, z);
      if (wall.depth < -0.02) continue;
      const velocity = velocityOf(car);
      const closing = -(velocity.x * wall.x + velocity.z * wall.z);
      if (closing > 0) knock(car, wall.x, wall.z, closing * (1 + bounce), closing);
    }
  }

  next.forEach((car, index) => {
    let [right, throttle] = [0, 0];
    if (avatar?.seat === index * definition.motion.car.seats.length) {
      right = avatar.steering.right;
      throttle = avatar.steering.ahead * (avatar.steering.ahead < 0 ? 0.55 : 1);
    } else if (drivers.has(index)) {
      const luck = roll();
      // About every four seconds, or soon after a good bump, somebody thinks of something else.
      const isBumped = Math.hypot(car.pushX, car.pushZ) > 1;
      const chance = (isBumped ? 1.5 : 0.25) * DT;
      if (luck < chance || car.mood === 0) car.mood = luck < chance ? luck / chance : luck;
      const aim = aimOf(ground, cars, index);
      const wanted = Math.atan2(car.x - aim.x, car.z - aim.z);
      const off = wrapAngle(wanted - car.heading);
      right = clamp(-off * 1.8, -1, 1);
      throttle = (0.78 + 0.22 * facet(car.mood, 17)) * (Math.abs(off) > 1.8 ? 0.6 : 1);
    }
    car.steer = approach(car.steer, right * power, WHEEL_SPEED * DT);
    const goal = throttle * topSpeed * power;
    const isSlowing = Math.abs(goal) < Math.abs(car.speed) || goal * car.speed < 0;
    car.speed = approach(car.speed, goal, acceleration * (isSlowing ? 1.6 : 1) * DT);
    car.speed = clamp(car.speed, -topSpeed * power, topSpeed * power);
    const pushed = Math.hypot(car.pushX, car.pushZ);
    const most = topSpeed * 1.2 * power;
    if (pushed > most) {
      car.pushX *= most / pushed;
      car.pushZ *= most / pushed;
    }
    // The motor turns with the wheel, so a car can get away from a wall by itself.
    const grip = clamp(Math.abs(car.speed) / 1.5 + Math.abs(throttle) * 0.6 * power, 0, 1);
    const way = car.speed < -0.05 ? -1 : 1;
    car.heading = wrapAngle(car.heading - car.steer * way * radians(turnRate) * grip * DT);
    car.progress += car.speed * DT;
    coast(car, fade);
  });

  separate(next, cars, bumper, (body) => {
    for (let round = 0; round < 2; round++) {
      for (const [x, z] of endsOf(body, bumper.half)) {
        const wall = outside(ground, bumper.radius, x, z);
        if (wall.depth <= 0) continue;
        body.x += wall.x * wall.depth;
        body.z += wall.z * wall.depth;
      }
    }
  });
  return next.map(settle);
}

// A road

/** How hard a driver plans to brake, which leaves plenty in hand. */
const PLANNED = 1.6;
/** Sideways pull that decides how fast a bend can be taken. */
const GRIP = 6.5;
/** From this far behind the last mark, nobody overtakes on the way home. */
const NO_PASSING = 14;
/** Seconds in hand on the way home, for getting past each other and on to the marks. */
const SLACK = STILL + 5;
/** Metres over which a car swings in to its mark. */
const PULL_IN = 2.7;
/** The quickest that it turns while it does so, in radians a second. */
const SWING = 2.6;

interface Road {
  readonly course: Course;
  readonly marks: readonly number[];
  /** The fastest that each bend can be taken, with room to brake for it. */
  limitAt(metres: number): number;
  /** Seconds for one lap at full speed. */
  readonly lap: number;
  /** Where to drive past cars that stand on their marks. */
  readonly passing: number;
}

const roadOf = (() => {
  const known = new WeakMap<Definition, Road>();
  return (definition: Definition, ground: Ground<'course'>): Road => {
    const before = known.get(definition);
    if (before) return before;
    const { topSpeed, car } = definition.motion;
    const course = courseOf(ground);
    const count = Math.ceil(course.length / 0.5);
    const gap = course.length / count;
    const limits = Array.from({ length: count }, (_, index) =>
      Math.min(topSpeed, Math.sqrt(GRIP / Math.max(1e-6, Math.abs(course.at(index * gap).bend)))),
    );
    // Twice round, so that a bend just after the start is seen from just before the end.
    for (let index = count * 2 - 1; index >= 0; index--) {
      const after = limits[(index + 1) % count] as number;
      const here = index % count;
      const most = Math.sqrt(after ** 2 + 2 * PLANNED * 1.5 * gap);
      limits[here] = Math.min(limits[here] as number, most);
    }
    const { right } = ground.grid;
    const road: Road = {
      course,
      marks: marksOf(ground),
      limitAt: (metres) =>
        limits[Math.floor(wrapMetres(metres, course.length) / gap) % count] as number,
      lap: limits.reduce((sum, limit) => sum + gap / limit, 0),
      passing: Math.abs(right) > 0.3 ? right - Math.sign(right) * (car.width + 0.15) : right,
    };
    known.set(definition, road);
    return road;
  };
})();

/** The distance that a car needs to stop gently. */
const stopping = (speed: number) => speed ** 2 / (2 * PLANNED) + 1.5;

/**
 * Sends the cars home. From here on, each one's progress counts up to its mark, which is below 0.
 * The first to come round takes the first mark, so nobody has to change places.
 */
function sendHome(
  cars: readonly Moving[],
  going: readonly number[],
  marks: readonly number[],
  { course: { length }, lap }: Road,
  time: number,
): void {
  const order = going
    .map((index) => ({ index, at: wrapMetres(cars[index]?.progress ?? 0, length) - length }))
    .sort((a, b) => b.at - a.at || a.index - b.index);
  let place = 0;
  for (const { index, at } of order) {
    const car = cars[index] as Moving;
    // A car that has no room left to stop goes round once more.
    const isClose = (marks[place] as number) - at < stopping(car.speed);
    car.progress = isClose ? at - length : at;
    if (!isClose) place++;
  }
  // If there is time, everybody has one more lap, which is better than waiting on the marks.
  const last = Math.min(...going.map((index) => cars[index]?.progress ?? 0));
  if (lap * (1 - last / length) * 1.12 + SLACK > time) return;
  for (const index of going) (cars[index] as Moving).progress -= length;
}

function stepCourse(
  definition: Definition,
  ground: Ground<'course'>,
  cars: readonly DrivenCar[],
  seconds: number,
  avatar: Avatar,
  taken: readonly number[],
  roll: () => number,
): DrivenCar[] {
  const { topSpeed, acceleration, turnRate, empties, car: shape } = definition.motion;
  const road = roadOf(definition, ground);
  const { course, marks, passing } = road;
  const { length } = course;
  const bumper = bumperOf(definition);
  const drivers = driversOf(definition, taken);
  const { guide, grid } = ground;
  const isOnMark = ({ speed, progress }: DrivenCar) =>
    speed === 0 && marks.some((mark) => Math.abs(mark - progress) < 0.02);
  const next = cars.map((car, index): Moving => ({
    ...car,
    fixed: empties === 'wait' && !drivers.has(index) && isOnMark(car),
  }));
  const going = next.flatMap(({ fixed }, index) => (fixed ? [] : [index]));
  const free = marks.filter(
    (mark) => !next.some(({ fixed, progress }) => fixed && Math.abs(mark - progress) < 0.02),
  );
  const isLate = seconds >= definition.duration - ground.home;
  if (isLate && going.every((index) => (next[index]?.progress ?? 0) > 0)) {
    sendHome(next, going, free, road, definition.duration - seconds);
  }
  const isHoming = isLate && going.every((index) => (next[index]?.progress ?? 0) <= 0);
  /** Metres that each car still has to go. */
  const left = new Map<number, number>();
  if (isHoming) {
    [...going]
      .sort((a, b) => (next[b]?.progress ?? 0) - (next[a]?.progress ?? 0) || a - b)
      .forEach((index, place) =>
        left.set(index, (free[place] ?? 0) - (next[index]?.progress ?? 0)),
      );
  }
  const zone = (marks.at(-1) as number) - NO_PASSING;
  const places = next.map((car) => {
    const { x, z, heading, bend } = course.at(car.progress);
    const right = (car.x - x) * Math.cos(heading) - (car.z - z) * Math.sin(heading);
    return { right, bend, heading, off: wrapAngle(heading - car.heading) };
  });
  const most = (off: number) =>
    ground.width / 2 - bumper.radius - bumper.half * Math.abs(Math.sin(off));

  bump(next, bumper, 0.1);

  for (const index of going) {
    const car = next[index] as Moving;
    const { right, bend, heading, off } = places[index] as (typeof places)[number];
    const togo = left.get(index);
    const isPlayer =
      avatar !== undefined && avatar.seat === index * definition.motion.car.seats.length;
    const isInZone = togo !== undefined && car.progress > zone;
    if (!isPlayer) {
      const luck = roll();
      const chance = 0.15 * DT;
      if (luck < chance || car.mood === 0) car.mood = luck < chance ? luck / chance : luck;
    }

    // Everybody in front, nearest first.
    const ahead = next
      .flatMap((other, each) => {
        const gap = wrapMetres(other.progress - car.progress, length);
        return each === index || gap > length / 2
          ? []
          : [{ gap, right: places[each]?.right ?? 0, speed: other.speed, fixed: other.fixed }];
      })
      .filter(({ gap }) => gap < 4 + car.speed ** 2 / PLANNED)
      .sort((a, b) => a.gap - b.gap);

    // Which part of the road to drive on.
    const edge = most(0);
    const clear = shape.width + 0.15;
    let line = (facet(car.mood, 7) * 2 - 1) * edge * 0.65;
    if (isInZone) {
      const isParkedBeside = next.some(
        ({ fixed, progress }) =>
          fixed && progress < car.progress + togo && progress > car.progress - 1,
      );
      line = isParkedBeside ? passing : grid.right;
    } else {
      for (const other of ahead) {
        const isSlow = other.fixed || other.speed < car.speed + 0.6;
        if (!isSlow || other.gap > 3 + car.speed || Math.abs(other.right - line) >= clear) continue;
        const sides = [other.right - clear, other.right + clear].filter(
          (side) => Math.abs(side) <= edge,
        );
        sides.sort((a, b) => Math.abs(a - right) - Math.abs(b - right));
        line = sides[0] ?? line;
      }
    }

    // How fast to go.
    let speed = topSpeed * (0.87 + 0.13 * facet(car.mood, 13));
    if (togo !== undefined) {
      const time = Math.max(0.5, definition.duration - STILL - 3 - seconds);
      speed = clamp(togo / time, topSpeed * 0.4, topSpeed);
    } else if (isPlayer) {
      const { ahead: throttle } = avatar.steering;
      speed = topSpeed * (0.9 + throttle * (throttle > 0 ? 0.1 : 0.5));
    }
    speed = Math.min(speed, road.limitAt(car.progress) * (isPlayer ? 1.08 : 1));
    for (const other of ahead) {
      const isInWay = Math.abs(other.right - right) < shape.width + 0.05;
      if (isInZone && !other.fixed) {
        const space = Math.max(0, other.gap - grid.apart);
        speed = Math.min(speed, Math.sqrt(other.speed ** 2 + 2 * PLANNED * space));
      } else if (isInWay && (!isPlayer || isInZone)) {
        const space = Math.max(0, other.gap - shape.length - 0.25);
        const safe = Math.sqrt(other.speed ** 2 + 2 * PLANNED * space);
        // It creeps past a car on its mark, and never waits for it to go.
        speed = Math.min(speed, other.fixed ? Math.max(1.2, safe) : safe);
      }
    }
    if (togo !== undefined) {
      speed = Math.min(speed, Math.sqrt(2 * PLANNED * Math.max(0, togo)), togo * 4 + 0.01);
      speed = Math.max(speed, -0.5);
    }
    const isSlowing = speed < car.speed;
    car.speed = approach(
      car.speed,
      speed,
      (isSlowing ? Math.max(6, acceleration) : acceleration) * DT,
    );

    if (togo !== undefined && Math.abs(togo) < 0.005) {
      const mark = car.progress + togo;
      const exact = marks.reduce((a, b) => (Math.abs(b - mark) < Math.abs(a - mark) ? b : a));
      Object.assign(car, standing, besideCourse(course, exact, grid.right), {
        progress: exact,
        mood: car.mood,
        fixed: true,
      });
      continue;
    }

    if (togo !== undefined && togo < PULL_IN) {
      // The last few metres always end square on the mark, wherever they began.
      const by = car.speed * DT;
      const shift = (metres: number) => smoothstep(metres / PULL_IN);
      const share = togo > 0 ? shift(togo - by) / Math.max(1e-9, shift(togo)) : 0;
      const beside = grid.right + (right - grid.right) * share;
      const slant = Math.abs(by) > 1e-9 ? Math.atan((beside - right) / Math.abs(by)) : 0;
      const swing = (slant - off) * Math.min(1, Math.max(Math.abs(by) / 0.45, DT * 6));
      const turned = off + clamp(swing, -SWING * DT, SWING * DT);
      car.steer = approach(car.steer, clamp((slant - off) * 2, -1, 1), WHEEL_SPEED * DT);
      const at = besideCourse(course, car.progress + by, beside);
      Object.assign(car, { x: at.x, z: at.z, heading: wrapAngle(at.heading - turned) });
      car.progress += by;
      car.pushX = car.pushZ = 0;
      continue;
    }

    const turning = radians(turnRate) * Math.min(1, 0.35 + car.speed / 3);
    // The road itself helps a car round, and straightens it up.
    const helped = guide * (bend * car.speed + 1.4 * off);
    let wanted: number;
    if (isPlayer && !isInZone) wanted = avatar.steering.right;
    else {
      const slant = clamp((line - right) / (0.8 * Math.max(1, car.speed)), -0.6, 0.6);
      wanted = clamp((helped - bend * car.speed + 4 * (slant - off)) / turning, -1, 1);
    }
    car.steer = approach(car.steer, wanted, WHEEL_SPEED * DT);
    let turned = off + (bend * car.speed - helped + car.steer * turning) * DT;
    if (Math.abs(right) > most(off) - 0.02 && turned * right > 0) {
      // Rubbing along the edge of the road straightens a car up and slows it down.
      const drag = togo === undefined ? 1.5 : 0;
      car.speed -= car.speed * Math.min(1, Math.abs(turned) * 2) * DT * drag;
      turned *= Math.exp(-2.5 * DT);
    }
    car.heading = wrapAngle(heading + bend * car.speed * DT - clamp(turned, -1, 1));
    coast(car, 5);
  }

  const keep = (body: Body, index: number) => {
    if (body.fixed) return;
    const car = next[index] as Moving;
    const { metres, right } = course.nearest(body.x, body.z, car.progress);
    const here = course.at(metres);
    const limit = most(wrapAngle(here.heading - body.heading));
    car.progress = metres;
    if (Math.abs(right) <= limit) return;
    const over = right - Math.sign(right) * limit;
    body.x -= Math.cos(here.heading) * over;
    body.z += Math.sin(here.heading) * over;
  };
  separate(next, cars, bumper, keep);
  next.forEach(keep);
  return next.map(settle);
}

// Seats and parts

function carFrame(definition: Definition, car: DrivenCar): Frame {
  const { floor, ground, car: shape } = definition.motion;
  let [height, slope] = [0, 0];
  if (ground.kind === 'course' && ground.humps) {
    const course = courseOf(ground);
    const reach = shape.length * 0.36;
    const [front, back] = [reach, -reach].map((by) => course.heightAt(car.progress + by)) as [
      number,
      number,
    ];
    height = (front + back) / 2;
    slope = Math.atan((front - back) / (2 * reach));
  }
  const flat = turn(move(GROUND, car.x, floor + height, car.z), 'y', car.heading);
  return slope === 0 ? flat : turn(flat, 'x', slope);
}

const carsOf = (definition: Definition, live: RideLive | undefined) =>
  live?.cars ?? firstMarks(definition);

export const driving: RideEngine<'driving'> = {
  flow: 'together',
  interval: () => 0,
  seats: (definition) => firstMarks(definition).length * definition.motion.car.seats.length,
  duration: ({ duration }) => duration,

  drive: {
    begin: firstMarks,
    steers: ({ motion }, seat) => seat % motion.car.seats.length === 0,
    step(definition, cars, seconds, avatar, taken, roll) {
      const { ground } = definition.motion;
      return ground.kind === 'arena'
        ? stepArena(definition, ground, cars, seconds, avatar, taken, roll)
        : stepCourse(definition, ground, cars, seconds, avatar, taken, roll);
    },
  },

  seatPose(definition, seat, _seconds, live) {
    const { seats, astride } = definition.motion.car;
    const car = carsOf(definition, live)[ownerOf(definition, seat)];
    const place = seats[seat % seats.length];
    if (!car || !place) throw new Error(`${definition.name} has no seat ${seat}`);
    return seatAt(
      move(carFrame(definition, car), place.x, place.y, place.z),
      astride ? 'saddle' : 'sit',
    );
  },

  parts(definition, seconds, live) {
    const { actors = [], car: shape } = definition.motion;
    const { shapes, wheels, steering, fittings = [] } = shape;
    const cars = carsOf(definition, live).flatMap((car, index): PartPose[] => {
      const frame = carFrame(definition, car);
      const column = move(frame, steering.x, steering.y, steering.z);
      return [
        partAt(`car-${index % shapes}`, frame),
        ...wheels.map(({ part, x, y, z, radius, steers }) => {
          const hub = move(frame, x, y, z);
          const facing = steers ? turn(hub, 'y', -car.steer * FRONT_WHEELS) : hub;
          return partAt(part, turn(facing, 'x', -car.progress / radius));
        }),
        partAt(
          steering.part,
          turn(turn(column, 'x', radians(-steering.tilt)), 'z', -car.steer * DRIVERS_WHEEL),
        ),
        // Each car is a little behind the one before, so that they do not all move as one.
        ...fittings.flatMap((fitting) => actorPoses(fitting, seconds + index * 1.7, frame)),
      ];
    });
    return [...cars, ...actors.flatMap((actor) => actorPoses(actor, seconds))];
  },

  problems(definition) {
    const { motion, duration } = definition;
    const { ground, car, topSpeed, acceleration } = motion;
    const problems: string[] = [];
    if (car.length < car.width) problems.push('a car must be at least as long as it is wide');
    for (const fitting of car.fittings ?? []) {
      problems.push(...actorProblems(fitting, duration, 'a car'));
      if ((fitting.keys?.length ?? 1) > 1 && !fitting.loops) {
        problems.push(`${fitting.part} must loop, because each car is at a different point in it`);
      }
    }
    for (const actor of motion.actors ?? []) {
      problems.push(...actorProblems(actor, duration, 'the ground'));
    }
    if (problems.length > 0) return problems;
    const bumper = bumperOf(definition);
    const cars = firstMarks(definition);
    const touches = cars.some((a, index) =>
      cars
        .slice(index + 1)
        .some((b) => gapBetween(a, b, bumper.half).distance < 2 * bumper.radius + 0.05),
    );
    if (touches) problems.push('two cars would begin too close together');
    if (ground.kind === 'arena') {
      const isOut = cars.some((mark) =>
        endsOf(mark, bumper.half).some(([x, z]) => outside(ground, bumper.radius, x, z).depth > 0),
      );
      if (isOut) problems.push('a car would begin outside the walls');
      return problems;
    }
    const count = ground.corners.length;
    ground.corners.forEach((corner, index) => {
      const after = ground.corners[(index + 1) % count] as typeof corner;
      const side = Math.hypot(after.x - corner.x, after.z - corner.z);
      const needed = cornerReach(ground, index) + cornerReach(ground, (index + 1) % count);
      if (needed > side + 1e-6) problems.push(`the side after corner ${index} is too short`);
      if (corner.radius < ground.width / 2 + 0.3) problems.push(`corner ${index} is too tight`);
    });
    if (problems.length > 0) return problems;
    const { grid } = ground;
    if (Math.abs(grid.right) + car.width / 2 > ground.width / 2) {
      problems.push('the marks are off the road');
    }
    const [a, b] = ground.corners as [
      (typeof ground.corners)[number],
      (typeof ground.corners)[number],
    ];
    const straight =
      Math.hypot(b.x - a.x, b.z - a.z) - cornerReach(ground, 0) - cornerReach(ground, 1);
    if (grid.first + (grid.cars - 1) * grid.apart > straight + 1.5) {
      problems.push('the first side is too short for every car to line up');
    }
    const road = roadOf(definition, ground);
    // Everybody has to cross the line once, and later has to come all the way round.
    const away = Math.abs(road.marks.at(-1) as number);
    const start = topSpeed / acceleration + away / (topSpeed * 0.5) + 2;
    const back = road.lap * (1 + (NO_PASSING + away) / 2 / road.course.length) + SLACK;
    if (ground.home < back) problems.push(`home must be at least ${Math.ceil(back)} seconds`);
    if (duration - ground.home < start) {
      problems.push(`the duration must be at least ${Math.ceil(ground.home + start)} seconds`);
    }
    return problems;
  },
};
