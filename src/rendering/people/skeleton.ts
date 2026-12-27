import { Matrix4, Quaternion, Vector3 } from 'three';

/**
 * Works out where every piece of a body goes. All of it is in the person's own space: metres for a
 * typical adult, facing -Z, with the feet, or the seat, at the origin.
 */

export const THIGH = 0.41;
export const SHIN = 0.37;
/** From the ankle to the bottom of the sole. */
export const ANKLE = 0.08;
/** From the ankle forward to the ball of the foot, where it bends. */
const BALL = 0.09;
const UPPER_ARM = 0.265;
const FOREARM = 0.3;
const HIP_WIDTH = 0.085;
const SHOULDER_WIDTH = 0.19;

/** Metres covered by one step with each foot. */
export const STRIDE = 1.2;
/** The share of each stride for which a foot is on the ground. */
export const PLANTED = 0.58;

export const JOINTS = [
  ...['hips', 'chest', 'head'],
  ...['left-upper-arm', 'left-forearm', 'right-upper-arm', 'right-forearm'],
  ...['left-thigh', 'left-shin', 'left-foot', 'right-thigh', 'right-shin', 'right-foot'],
  ...['hand', 'left-hand'],
] as const;
export type Joint = (typeof JOINTS)[number];
export type Skeleton = Readonly<Record<Joint, Matrix4>>;

export const createSkeleton = (): Skeleton =>
  Object.fromEntries(JOINTS.map((joint) => [joint, new Matrix4()])) as unknown as Skeleton;

export type Stance = 'stand' | 'walk' | 'sit' | 'astride' | 'saddle' | 'slide' | 'fly';

export interface Posture {
  readonly stance: Stance;
  /** Metres walked so far, which times the steps. */
  readonly walked: number;
  /** From 0 for standing still to 1 for walking. */
  readonly moving: number;
  /** Seconds, for small movements that never stop. */
  readonly seconds: number;
  /** Puts neighbours out of step. */
  readonly offset: number;
  /** Something in the right hand: food held `high`, or a tool held `low` with a straight arm. */
  readonly carrying: 'high' | 'low' | undefined;
  /** True to bend the left arm, with a prize under it or a string in its hand. */
  readonly holdsLeft?: boolean;
  /** How far food is on its way to the mouth, from 0 to 1. Without it, people eat now and then. */
  readonly bite?: number | undefined;
  /** From -1 to 1. Lifts the arms on an exciting Ride. */
  readonly thrill: number;
  /** For somebody getting into a seat: from 0 for just standing up to 1 for seated. */
  readonly seated?: number;
}

const DOWN = new Vector3(0, -1, 0);
const ONE = new Vector3(1, 1, 1);
const [a, b, c, bend, along] = Array.from({ length: 5 }, () => new Vector3()) as [
  Vector3,
  Vector3,
  Vector3,
  Vector3,
  Vector3,
];
const [q1, q2, q3] = [new Quaternion(), new Quaternion(), new Quaternion()];

/**
 * Bends a limb of two parts so that its end reaches a target. `towards` is the way that the knee or
 * elbow points. Writes the upper and lower parts, and returns where the end really is.
 */
export function reach(
  root: Vector3,
  target: Vector3,
  [upperLength, lowerLength]: readonly [number, number],
  towards: Vector3,
  upper: Matrix4,
  lower: Matrix4,
  end: Vector3,
): Vector3 {
  a.subVectors(target, root);
  const longest = (upperLength + lowerLength) * 0.9995;
  const distance = Math.min(
    longest,
    Math.max(Math.abs(upperLength - lowerLength) + 0.02, a.length()),
  );
  a.normalize();
  // How far along the straight line the joint is, and how far out to the side.
  const share = (distance ** 2 + upperLength ** 2 - lowerLength ** 2) / (2 * distance);
  const out = Math.sqrt(Math.max(0, upperLength ** 2 - share ** 2));
  bend.copy(towards).addScaledVector(a, -towards.dot(a)).normalize();
  b.copy(root).addScaledVector(a, share).addScaledVector(bend, out);
  end.copy(root).addScaledVector(a, distance);
  limb(root, b, bend, upper);
  limb(b, end, bend, lower);
  return end;
}

/** Points a limb, which is modelled hanging down, from one place to another. */
function limb(from: Vector3, to: Vector3, front: Vector3, out: Matrix4): void {
  along.subVectors(to, from).normalize();
  q1.setFromUnitVectors(DOWN, along);
  // Then twist it so that its front faces the same way as the bend.
  c.set(0, 0, -1).applyQuaternion(q1);
  q2.setFromUnitVectors(c, bendFrom(front, along));
  out.compose(from, q2.multiply(q1), ONE);
}

const flat = new Vector3();
const bendFrom = (front: Vector3, line: Vector3): Vector3 =>
  flat.copy(front).addScaledVector(line, -front.dot(line)).normalize();

export interface Step {
  /** How far the ball of the foot is ahead of the body, in metres. */
  ahead: number;
  /** Height of the ball of the foot above the ground. */
  lift: number;
  /** How far the heel is raised, in radians. */
  heel: number;
  planted: boolean;
}

/**
 * Where a foot is at one point in the stride, from 0 to 1. While it is planted it moves back at
 * exactly the speed that the body moves forward, so it stays still on the ground.
 */
export function stepAt(phase: number, out: Step): Step {
  const place = phase - Math.floor(phase);
  const half = (STRIDE * PLANTED) / 2;
  if (place < PLANTED) {
    out.ahead = half - place * STRIDE;
    out.lift = 0;
    const late = Math.max(0, (place / PLANTED - 0.55) / 0.45);
    out.heel = late * late * 0.75;
    out.planted = true;
    return out;
  }
  const t = (place - PLANTED) / (1 - PLANTED);
  const smooth = t * t * (3 - 2 * t);
  out.ahead = -half + smooth * half * 2;
  out.lift = Math.sin(t * Math.PI) * 0.075;
  out.heel = 0.75 * (1 - smooth) * (1 - t) - Math.sin(t * Math.PI) * 0.1 * t;
  out.planted = false;
  return out;
}

const step: Step = { ahead: 0, lift: 0, heel: 0, planted: true };
const [hip, foot, knee, reached, shoulder, hand, elbow] = Array.from(
  { length: 7 },
  () => new Vector3(),
) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
const waist = new Vector3();
const [chestTurn, headTurn] = [new Quaternion(), new Quaternion()];
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

/** Height of the pelvis above the seat when somebody has just stood up in front of it. */
const STANDING_UP = 0.45;

/** Lower than the arm can reach, which keeps it straight. */
const LOW_HAND = 0.74;

const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** Fills in the skeleton for a posture. */
export function pose(skeleton: Skeleton, posture: Posture): void {
  const { stance, walked, seconds, offset, carrying, thrill, seated = 1 } = posture;
  const isUpright = stance === 'stand' || stance === 'walk';
  const moving = isUpright ? posture.moving : 0;
  const phase = walked / STRIDE;
  const sway = Math.sin(seconds * 0.9 + offset * 7);

  // The pelvis. Seated people have it just above the seat.
  const hipHeight = isUpright
    ? mix(0.9, 0.862 + Math.cos(phase * Math.PI * 4) * 0.014, moving)
    : stance === 'fly'
      ? 0
      : mix(STANDING_UP, 0.115, seated);
  const shift = isUpright ? (1 - moving) * sway * 0.018 : 0;
  a.set(shift, hipHeight, 0);
  q3.setFromAxisAngle(Y, isUpright ? Math.sin(phase * Math.PI * 2) * 0.09 * moving : 0);
  skeleton.hips.compose(a, q3, ONE);

  const lean =
    stance === 'sit'
      ? // Leaning forward half-way, as anybody does when they sit down.
        0.1 - Math.sin(seated * Math.PI) * 0.5
      : stance === 'slide'
        ? 0.24
        : stance === 'astride' || stance === 'saddle'
          ? -0.06
          : stance === 'fly'
            ? 0.12
            : -0.035 * moving;
  chestTurn
    .setFromAxisAngle(X, lean)
    .multiply(
      q1.setFromAxisAngle(Y, isUpright ? -Math.sin(phase * Math.PI * 2) * 0.08 * moving : 0),
    )
    .multiply(q1.setFromAxisAngle(Z, isUpright ? -shift * 1.5 : 0));
  waist.set(shift, hipHeight + 0.1, 0);
  skeleton.chest.compose(waist, chestTurn, ONE);

  const glance = Math.sin(seconds * 0.37 + offset * 11) * Math.sin(seconds * 0.23 + offset * 5);
  headTurn
    .copy(chestTurn)
    .slerp(q1.identity(), stance === 'slide' ? 0.9 : 0.6)
    .multiply(q1.setFromAxisAngle(Y, glance * (isUpright ? mix(0.7, 0.3, moving) : 0.45)))
    .multiply(q1.setFromAxisAngle(X, sway * 0.03));
  skeleton.head.compose(c.set(0, 0.48, -0.004).applyMatrix4(skeleton.chest), headTurn, ONE);

  for (const side of [-1, 1] as const) {
    const name = side < 0 ? 'left' : 'right';
    legs(skeleton, name, side, stance, phase + (side < 0 ? 0 : 0.5), moving, hipHeight, shift);
    if (stance === 'sit' && seated < 1) standUp(skeleton, name, side, hipHeight, seated);
    const swing = isUpright
      ? Math.sin((phase + (side < 0 ? 0.32 : 0.82)) * Math.PI * 2) * moving
      : 0;
    const holds =
      stance === 'slide'
        ? undefined
        : side > 0
          ? carrying
          : posture.holdsLeft
            ? 'close'
            : undefined;
    arms(skeleton, name, side, stance, swing, holds, thrill, seconds + offset * 9, posture.bite);
  }
}

function legs(
  skeleton: Skeleton,
  name: 'left' | 'right',
  side: number,
  stance: Stance,
  phase: number,
  moving: number,
  hipHeight: number,
  shift: number,
): void {
  hip.set(side * HIP_WIDTH + shift, hipHeight - 0.045, 0);
  let heel = 0;
  knee.set(0, 0, -1);
  if (stance === 'stand' || stance === 'walk') {
    stepAt(phase, step);
    const ahead = mix(side * 0.015, step.ahead, moving);
    heel = step.heel * moving;
    const lift = step.lift * moving;
    // The ankle turns about the ball of the foot, which is what stays still on the ground.
    foot.set(
      side * mix(0.1, 0.075, moving),
      lift + ANKLE * Math.cos(heel) + BALL * Math.sin(heel),
      -ahead + BALL * (Math.cos(heel) - 1) - ANKLE * Math.sin(heel),
    );
  } else if (stance === 'astride' || stance === 'saddle') {
    // Knees either side of the horse, with the feet in the stirrups.
    foot.set(side * 0.3, -0.44, -0.12);
    knee.set(side * 0.75, 0.15, -1);
    heel = -0.15;
  } else if (stance === 'slide') {
    foot.set(side * 0.1, 0.1, -0.76);
    knee.set(0, 1, 0);
    heel = -1.2;
  } else if (stance === 'fly') {
    // Stretched out, with the toes pointing back.
    foot.set(side * 0.1, hipHeight - 0.8, 0.1);
    knee.set(0, 0, -1);
    heel = 1.1;
  } else {
    foot.set(side * 0.1, -0.3, -0.47);
    knee.set(0, 1, -0.4);
  }
  reach(
    hip,
    foot,
    [THIGH, SHIN],
    knee,
    skeleton[`${name}-thigh`],
    skeleton[`${name}-shin`],
    reached,
  );
  q1.setFromAxisAngle(X, -heel);
  skeleton[`${name}-foot`].compose(reached, q1, ONE);
}

/** Keeps the feet on the floor while somebody gets into a seat, or out of it. */
function standUp(
  skeleton: Skeleton,
  name: 'left' | 'right',
  side: number,
  hipHeight: number,
  seated: number,
): void {
  hip.set(side * HIP_WIDTH, hipHeight - 0.045, 0);
  foot.set(side * 0.1, mix(-0.45 + ANKLE, -0.3, seated), mix(0, -0.47, seated));
  reach(
    hip,
    foot,
    [THIGH, SHIN],
    knee.set(0, 0.2, -1),
    skeleton[`${name}-thigh`],
    skeleton[`${name}-shin`],
    reached,
  );
  skeleton[`${name}-foot`].compose(reached, q1.identity(), ONE);
}

function arms(
  skeleton: Skeleton,
  name: 'left' | 'right',
  side: number,
  stance: Stance,
  swing: number,
  holds: Posture['carrying'] | 'close',
  thrill: number,
  time: number,
  eating: number | undefined,
): void {
  shoulder.set(side * SHOULDER_WIDTH, 0.365, 0).applyMatrix4(skeleton.chest);
  elbow.set(side * 0.55, -0.25, 1);
  const height = waist.y;
  if (holds === 'low') {
    // Tools reach down to the ground, so the hand stays at one height.
    hand.set(side * 0.19, LOW_HAND, -0.32);
    elbow.set(side * 0.6, -1, 0.3);
  } else if (holds === 'close') {
    // Held against the body, and moving a little with each step.
    hand.set(side * 0.2, height + 0.13 + Math.abs(swing) * 0.015, -0.25 - swing * 0.03);
    elbow.set(side * 0.7, -1, 0.5);
  } else if (holds) {
    // Every so often the hand goes up for a bite.
    const bite = eating ?? Math.max(0, Math.sin(time * 0.8) - 0.86) / 0.14;
    hand.set(side * mix(0.19, 0.05, bite), height + mix(0.24, 0.44, bite), mix(-0.32, -0.24, bite));
    elbow.set(side * 0.6, -1, 0.3);
  } else if (stance === 'sit') {
    const up = Math.max(0, thrill);
    hand.set(side * mix(0.2, 0.3, up), height + mix(0.09, 0.9, up), mix(-0.36, -0.1, up));
    elbow.set(side, mix(-0.4, 0, up), 0.4);
  } else if (stance === 'astride') {
    // Both hands on the pole.
    hand.set(side * 0.03, height + (side < 0 ? 0.3 : 0.18), -0.4);
    elbow.set(side, -0.8, 0.2);
  } else if (stance === 'fly') {
    // Arms out in front, like somebody flying.
    const up = Math.max(0, thrill);
    hand.set(side * mix(0.24, 0.4, up), height + mix(0.55, 0.78, up), mix(-0.42, -0.18, up));
    elbow.set(side, 0, 0.3);
  } else if (stance === 'saddle') {
    // One hand on each end of a pair of handlebars.
    hand.set(side * 0.29, height + 0.17, -0.4);
    elbow.set(side, -0.5, 0.3);
  } else if (stance === 'slide') {
    hand.set(side * 0.21, 0.14, -0.38);
    elbow.set(side, 0.1, 0.5);
  } else {
    hand.set(side * 0.255, height - 0.17 + Math.abs(swing) * 0.05, -0.05 - swing * 0.24);
  }
  reach(
    shoulder,
    hand,
    [UPPER_ARM, FOREARM],
    elbow,
    skeleton[`${name}-upper-arm`],
    skeleton[`${name}-forearm`],
    reached,
  );
  // Things in the hand stay upright.
  skeleton[side > 0 ? 'hand' : 'left-hand'].makeTranslation(
    reached.x,
    reached.y + 0.02,
    reached.z - 0.02,
  );
}
