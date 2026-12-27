import type { Actor } from '../content/schema.ts';
import { smoothstep } from './engine.ts';
import type { PartPose } from './engine.ts';
import { GROUND, move, partAt, radians, turn } from './frame.ts';
import type { Frame } from './frame.ts';

type Key = NonNullable<Actor['keys']>[number];

const FIELDS = ['x', 'y', 'z', 'yaw', 'pitch', 'roll'] as const;

type Place = Record<(typeof FIELDS)[number], number>;

/** How fast something passes a key, between its speeds before and after. It never overshoots. */
const passing = (before: number, after: number): number =>
  before * after > 0 ? (2 * before * after) / (before + after) : 0;

function between({ keys = [], flows, loops }: Actor, seconds: number): Place {
  const next = keys.findIndex(({ at }) => at > seconds);
  const end = next < 0 ? keys.length - 1 : next;
  const start = Math.max(0, end - (next < 0 ? 0 : 1));
  const [a, b] = [keys[start] as Key, keys[end] as Key];
  const lasts = b.at - a.at;
  const share = lasts > 0 ? (seconds - a.at) / lasts : 1;
  const speed = (index: number, field: (typeof FIELDS)[number]): number => {
    const legs = keys.length - 1;
    const leg = loops ? ((index % legs) + legs) % legs : index;
    const [from, to] = [keys[leg], keys[leg + 1]];
    return from && to ? ((to[field] ?? 0) - (from[field] ?? 0)) / (to.at - from.at) : 0;
  };
  const [x, y, z, yaw, pitch, roll] = FIELDS.map((field) => {
    const [from, to] = [a[field] ?? 0, b[field] ?? 0];
    const eased = from + (to - from) * (share < 1 ? smoothstep(share) : 1);
    if (!flows || share >= 1 || start === end) return eased;
    const [leaves, arrives] = [
      passing(speed(start - 1, field), speed(start, field)),
      passing(speed(start, field), speed(end, field)),
    ];
    const left = 1 - share;
    return eased + lasts * share * left * (leaves * left - arrives * share);
  }) as [number, number, number, number, number, number];
  return { x, y, z, yaw, pitch, roll };
}

/**
 * Where an animated part and its limbs are. Its keys carry it from place to place, easing in and
 * out of each, and its moves go on for ever. `seconds` counts from when the scene that it belongs
 * to began. An actor that is fixed to something else is measured from its `base`.
 */
export function actorPoses(actor: Actor, seconds: number, base: Frame = GROUND): PartPose[] {
  const frame = actorFrame(actor, seconds, base);
  return [
    partAt(actor.part, frame),
    ...(actor.limbs ?? []).map((limb) => partAt(limb.part, actorFrame(limb, seconds, frame))),
  ];
}

/** One actor as a frame that seats can be fixed to. Movement is measured from `base`. */
export function actorFrame(actor: Actor, seconds: number, base: Frame = GROUND): Frame {
  let frame = base;
  if (actor.keys) {
    const last = actor.keys.at(-1)?.at ?? 0;
    const time = actor.loops && last > 0 ? ((seconds % last) + last) % last : seconds;
    const { x, y, z, yaw, pitch, roll } = between(actor, time);
    frame = move(frame, x, y, z);
    if (yaw) frame = turn(frame, 'y', radians(yaw));
    if (pitch) frame = turn(frame, 'x', radians(pitch));
    if (roll) frame = turn(frame, 'z', radians(roll));
  }
  for (const { kind, axis, amount, period, offset = 0 } of actor.moves ?? []) {
    const share = seconds / period + offset;
    if (kind === 'turn') frame = turn(frame, axis, share * Math.PI * 2 * Math.sign(amount));
    else {
      const swing =
        kind === 'glide'
          ? (share - Math.floor(share)) * amount
          : Math.sin(share * Math.PI * 2) * amount;
      if (kind === 'rock') frame = turn(frame, axis, radians(swing));
      else {
        const along = (own: string) => (own === axis ? swing : 0);
        frame = move(frame, along('x'), along('y'), along('z'));
      }
    }
  }
  return frame;
}

/** Finds anything that would jump when a scene that lasts this many seconds begins again. */
export function actorProblems(
  { part, keys, loops, moves, limbs = [] }: Actor,
  seconds: number,
  scene: string,
): string[] {
  const problems = limbs.flatMap((limb) => actorProblems(limb, seconds, scene));
  const [first, last] = [keys?.[0], keys?.at(-1)];
  if (first && last) {
    if (FIELDS.some((field) => Math.abs((first[field] ?? 0) - (last[field] ?? 0)) % 360 > 1e-6)) {
      problems.push(`${part} in ${scene} does not end where it began`);
    }
    if (last.at > seconds) problems.push(`${part} in ${scene} takes too long`);
    if (loops && !isWhole(seconds / last.at)) {
      problems.push(`${part} in ${scene} would stop in the middle of a loop`);
    }
    if (keys?.some(({ at }, index) => index > 0 && at <= (keys[index - 1]?.at ?? 0))) {
      problems.push(`${part} in ${scene} has its keys out of order`);
    }
  }
  if (moves?.some(({ period }) => !isWhole(seconds / period))) {
    problems.push(`${part} in ${scene} would stop in the middle of a movement`);
  }
  return problems;
}

const isWhole = (value: number): boolean => Math.abs(value - Math.round(value)) < 1e-4;
