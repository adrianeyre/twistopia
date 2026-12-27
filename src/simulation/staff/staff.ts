import { isAttraction, nameOf } from '../building/objects.ts';
import type { Attraction } from '../building/objects.ts';
import { GATE_KEY } from '../building/paths.ts';
import { STEPS_PER_MONTH, STEPS_PER_SECOND, STEP_SECONDS } from '../calendar.ts';
import { facilityDefinition } from '../content/catalogue.ts';
import { tileOf } from '../grid.ts';
import type { Tile } from '../grid.ts';
import { post } from '../money.ts';
import {
  finishInspection,
  finishRepair,
  isInspectionDue,
  releaseHold,
} from '../rides/reliability.ts';
import { takesRubbish } from '../services.ts';
import { buildingsOf, findObject, layoutOf, roll } from '../state.ts';
import type { ParkState } from '../state.ts';
import { placeOnTile } from '../visitors/crowd.ts';
import { NEEDS, within } from '../visitors/needs.ts';
import { think } from '../visitors/thoughts.ts';
import { moveTowards } from '../visitors/visitor.ts';
import type { Walker } from '../visitors/visitor.ts';

import { ACTS, actOf } from './acts.ts';
import type { ActId } from './acts.ts';

export const ROLES = ['mechanic', 'cleaner', 'entertainer'] as const;
export type Role = (typeof ROLES)[number];

/** Every setting for staff. Wages are in pennies for each month, and times are in seconds. */
export const STAFF_SETTINGS = {
  mechanic: { name: 'Mechanic', wage: 9_000, does: 'Repairs and inspects Rides.' },
  cleaner: { name: 'Cleaner', wage: 6_000, does: 'Clears litter and empties bins.' },
  entertainer: { name: 'Entertainer', wage: 7_000, does: 'Cheers people up, above all in queues.' },
  repairSeconds: 20,
  inspectSeconds: 8,
  sweepSeconds: 1.5,
  mopSeconds: 4,
  emptySeconds: 2.5,
  performSeconds: 14,
  /** How far away people can enjoy an entertainer, in metres. */
  audience: 9,
  /** An entertainer goes to queues with at least this many people. */
  worthwhileQueue: 3,
  /** Cleaners empty a bin once it is this full. */
  emptyAt: 0.5,
  pace: 1.7,
  most: 40,
} as const;

/** The tiles that somebody works in, from one corner to the other, with both included. */
export interface Area {
  readonly from: Tile;
  readonly to: Tile;
}

type Task =
  | { readonly kind: 'repair' | 'inspect' | 'empty'; readonly id: number }
  | { readonly kind: 'clean'; readonly tile: number }
  | { readonly kind: 'perform'; readonly tile: number };

export interface StaffMember extends Walker {
  readonly role: Role;
  /** Who an entertainer plays. Null for all other staff. */
  readonly act: ActId | null;
  activity: 'walking' | 'working';
  task: Task | null;
  /** The step on which the work began, once they are there. */
  since: number;
  /** Null means the whole park. */
  area: Area | null;
  readonly hiredAt: number;
  /** The step up to which they have been paid. */
  paidUntil: number;
}

export const isInArea = (area: Area | null, key: number): boolean => {
  if (!area) return true;
  const { x, z } = tileOf(key);
  return x >= area.from.x && x <= area.to.x && z >= area.from.z && z <= area.to.z;
};

/** What to call somebody: the name of their act, or of their job. */
export const staffName = ({ role, act }: Pick<StaffMember, 'role' | 'act'>): string =>
  act ? actOf(act).name : STAFF_SETTINGS[role].name;

/** The act for an entertainer when nobody has asked for one: the first that is not in the park. */
function nextAct(state: ParkState): ActId {
  const here = new Set(state.staff.map(({ act }) => act));
  const fresh = ACTS.find(({ id }) => !here.has(id));
  return (fresh ?? (ACTS[state.nextStaff % ACTS.length] as (typeof ACTS)[number])).id;
}

/** `wanted` chooses an entertainer. It means nothing for other staff. */
export function hire(state: ParkState, role: Role, wanted?: ActId): string | undefined {
  if (role === 'entertainer' && wanted && !ACTS.some(({ id }) => id === wanted)) {
    return 'There is no such entertainer.';
  }
  if (state.staff.length >= STAFF_SETTINGS.most) {
    return `You can have ${STAFF_SETTINGS.most} staff at most.`;
  }
  const act = role === 'entertainer' ? (wanted ?? nextAct(state)) : null;
  const id = state.nextStaff++;
  state.staff.push({
    id,
    role,
    act,
    ...placeOnTile(state, id, GATE_KEY),
    heading: 0,
    walked: 0,
    activity: 'walking',
    task: null,
    since: 0,
    tile: GATE_KEY,
    previous: GATE_KEY,
    route: [],
    pace: STAFF_SETTINGS.pace,
    area: null,
    hiredAt: state.step,
    paidUntil: state.step,
  });
  return undefined;
}

/** Pays one person for the part of a month they have worked since they were last paid. */
function pay(state: ParkState, member: StaffMember): void {
  const share = (state.step - member.paidUntil) / STEPS_PER_MONTH;
  member.paidUntil = state.step;
  post(state, 'wages', -Math.round(STAFF_SETTINGS[member.role].wage * share));
}

/** Wages are due at the end of each month, whatever the balance is. */
export function payWages(state: ParkState): void {
  for (const member of state.staff) pay(state, member);
}

export function dismiss(state: ParkState, id: number): string | undefined {
  const member = state.staff.find((each) => each.id === id);
  if (!member) return 'They no longer work here.';
  pay(state, member);
  dropTask(state, member);
  state.staff = state.staff.filter((each) => each !== member);
  return undefined;
}

export function setArea(state: ParkState, id: number, area: Area | null): string | undefined {
  const member = state.staff.find((each) => each.id === id);
  if (!member) return 'They no longer work here.';
  member.area = area && {
    from: { x: Math.min(area.from.x, area.to.x), z: Math.min(area.from.z, area.to.z) },
    to: { x: Math.max(area.from.x, area.to.x), z: Math.max(area.from.z, area.to.z) },
  };
  dropTask(state, member);
  return undefined;
}

function dropTask(state: ParkState, member: StaffMember): void {
  if (member.task?.kind === 'inspect') releaseHold(state, member.task.id);
  member.task = null;
  member.activity = 'walking';
}

/** The path tile that a mechanic works from. */
function doorTile(state: ParkState, id: number): number | undefined {
  const layout = layoutOf(state).attraction(id);
  return layout?.exit ?? layout?.entry;
}

/** The path tile that a task is done from, or undefined if it is over or out of reach. */
function taskTile(state: ParkState, task: Task): number | undefined {
  switch (task.kind) {
    case 'repair':
      return state.attractions[task.id]?.phase === 'broken' ? doorTile(state, task.id) : undefined;
    case 'inspect': {
      const object = findObject(state, task.id);
      const runtime = state.attractions[task.id];
      const isDue =
        object &&
        isAttraction(object) &&
        runtime &&
        isInspectionDue(object, runtime, state.step) &&
        runtime.phase !== 'broken' &&
        runtime.phase !== 'testing' &&
        runtime.hold !== 'fault';
      return isDue ? doorTile(state, task.id) : undefined;
    }
    case 'empty':
      return (state.facilities[task.id]?.rubbish ?? 0) > 0
        ? layoutOf(state).facility(task.id)?.entry
        : undefined;
    case 'clean':
      return state.litter[task.tile] ? task.tile : undefined;
    case 'perform':
      return task.tile;
  }
}

const sameTask = (a: Task, b: Task) =>
  a.kind === b.kind && ('id' in a ? 'id' in b && a.id === b.id : 'tile' in b && a.tile === b.tile);

/** Lists the work that waits for one kind of staff, with the most urgent first. */
function workFor(state: ParkState, role: Role): Task[][] {
  const attractions = buildingsOf(state).filter(isAttraction);
  if (role === 'mechanic') {
    const tasks = (kind: 'repair' | 'inspect') => attractions.map(({ id }): Task => ({ kind, id }));
    return [tasks('repair'), tasks('inspect')];
  }
  if (role === 'cleaner') {
    const bins = buildingsOf(state).flatMap((object): Task[] => {
      if (object.kind !== 'facility') return [];
      const { serves, capacity } = facilityDefinition(object.definition);
      const rubbish = state.facilities[object.id]?.rubbish ?? 0;
      const isFull = takesRubbish(serves) && rubbish >= capacity * STAFF_SETTINGS.emptyAt;
      return isFull ? [{ kind: 'empty', id: object.id }] : [];
    });
    const dirty = Object.keys(state.litter).map((key): Task => ({
      kind: 'clean',
      tile: Number(key),
    }));
    return [[...bins, ...dirty]];
  }
  const queues = attractions.flatMap(({ id }): Task[] => {
    const waiting = state.attractions[id]?.queue.length ?? 0;
    const tile = layoutOf(state).attraction(id)?.entry;
    return tile !== undefined && waiting >= STAFF_SETTINGS.worthwhileQueue
      ? [{ kind: 'perform', tile }]
      : [];
  });
  return [queues];
}

function chooseTask(state: ParkState, member: StaffMember): Task | null {
  const taken = state.staff.flatMap(({ id, task }) => (task && id !== member.id ? [task] : []));
  for (const tasks of workFor(state, member.role)) {
    const byTile = new Map<number, Task>();
    for (const task of tasks) {
      const tile = taskTile(state, task);
      if (tile === undefined || !isInArea(member.area, tile)) continue;
      if (!taken.some((other) => sameTask(other, task))) byTile.set(tile, task);
    }
    // An entertainer moves on, so that every queue gets a turn.
    if (member.role === 'entertainer' && byTile.size > 1) byTile.delete(member.tile);
    if (byTile.size === 0) continue;
    const nearest = layoutOf(state).findNearest(member.tile, (key) => byTile.has(key));
    if (nearest !== undefined) return byTile.get(nearest) ?? null;
  }
  return null;
}

function wander(state: ParkState, member: StaffMember): void {
  const layout = layoutOf(state);
  let choices = layout.neighbours(member.tile).filter((key) => key !== GATE_KEY);
  if (isInArea(member.area, member.tile)) {
    choices = choices.filter((key) => isInArea(member.area, key));
  } else {
    // Outside their area, so they walk to the nearest part of it.
    const inside = layout.findNearest(member.tile, (key) => isInArea(member.area, key));
    const next = inside === undefined ? undefined : layout.towards(member.tile, inside);
    if (next !== undefined) choices = [next];
  }
  const onward = choices.filter((key) => key !== member.previous);
  const next = onward.length > 0 ? onward[Math.floor(roll(state) * onward.length)] : choices[0];
  member.previous = member.tile;
  if (next !== undefined) member.tile = next;
}

function decide(state: ParkState, member: StaffMember): void {
  if (member.task && taskTile(state, member.task) === undefined) dropTask(state, member);
  member.task ??= chooseTask(state, member);
  const target = member.task && taskTile(state, member.task);
  if (!member.task || target === undefined || target === null) {
    wander(state, member);
    return;
  }
  if (member.tile === target) {
    member.activity = 'working';
    member.since = state.step;
    return;
  }
  const next = layoutOf(state).towards(member.tile, target);
  if (next === undefined) {
    dropTask(state, member);
    wander(state, member);
    return;
  }
  member.previous = member.tile;
  member.tile = next;
}

/** Turns to face the thing they are working on. */
function faceRide(state: ParkState, member: StaffMember, object: Attraction): void {
  const gate = layoutOf(state).attraction(object.id)?.doorways?.exit.gate;
  if (gate) member.heading = Math.atan2(-(gate.x - member.x), -(gate.z - member.z));
}

function entertain(state: ParkState, member: StaffMember): void {
  const { audience } = STAFF_SETTINGS;
  const { entertained, entertainedInQueue } = NEEDS.events;
  for (const visitor of state.visitors) {
    if (Math.hypot(visitor.x - member.x, visitor.z - member.z) > audience) continue;
    if (visitor.activity === 'riding' || visitor.activity === 'inside') continue;
    const isWaiting = visitor.activity === 'queueing';
    visitor.happiness = within(
      visitor.happiness + entertained + (isWaiting ? entertainedInQueue : 0),
    );
    visitor.entertainedAt = state.step;
    think(state, visitor, 'entertained');
  }
}

function work(state: ParkState, member: StaffMember): void {
  const { task } = member;
  if (!task || taskTile(state, task) === undefined) {
    dropTask(state, member);
    return;
  }
  const seconds = (state.step - member.since) * STEP_SECONDS;
  switch (task.kind) {
    case 'repair':
    case 'inspect': {
      const object = findObject(state, task.id);
      const runtime = state.attractions[task.id];
      if (!object || !isAttraction(object) || !runtime) return;
      faceRide(state, member, object);
      if (task.kind === 'inspect' && runtime.phase !== 'inspecting') {
        // The people on it finish their ride first.
        runtime.hold = 'inspection';
        member.since = state.step;
        return;
      }
      const needed =
        task.kind === 'repair' ? STAFF_SETTINGS.repairSeconds : STAFF_SETTINGS.inspectSeconds;
      if (seconds < needed) return;
      if (task.kind === 'repair') finishRepair(state, object);
      else finishInspection(state, object.id);
      break;
    }
    case 'empty': {
      if (seconds < STAFF_SETTINGS.emptySeconds) return;
      const bin = state.facilities[task.id];
      if (bin) bin.rubbish = 0;
      break;
    }
    case 'clean': {
      const isIll = (state.litter[task.tile]?.sick ?? 0) > 0;
      if (seconds < (isIll ? STAFF_SETTINGS.mopSeconds : STAFF_SETTINGS.sweepSeconds)) return;
      const litter = { ...state.litter };
      Reflect.deleteProperty(litter, task.tile);
      state.litter = litter;
      break;
    }
    case 'perform':
      if (seconds < STAFF_SETTINGS.performSeconds) return;
      break;
  }
  member.task = null;
  member.activity = 'walking';
}

export function stepStaff(state: ParkState): void {
  for (const member of state.staff) {
    if (member.role === 'entertainer' && (state.step + member.id) % STEPS_PER_SECOND === 0) {
      entertain(state, member);
    }
    if (member.activity === 'working') {
      work(state, member);
      continue;
    }
    if (member.route.length > 0) {
      const target = member.route[0];
      if (target && moveTowards(member, target, member.pace * STEP_SECONDS)) member.route.shift();
      continue;
    }
    const target = placeOnTile(state, member.id, member.tile);
    const arrived = moveTowards(member, target, member.pace * STEP_SECONDS);
    member.y = layoutOf(state).heightAt(member.x, member.z);
    if (arrived) decide(state, member);
  }
}

/** Sends staff to the nearest path if the one they were on has gone. */
export function settleStaff(state: ParkState): void {
  const layout = layoutOf(state);
  for (const member of state.staff) {
    if (layout.connected.has(member.tile)) continue;
    const way = layout.wayToPath(member.x, member.z);
    const tile = way?.tile ?? GATE_KEY;
    const place = placeOnTile(state, member.id, tile);
    if (!way) Object.assign(member, place);
    dropTask(state, member);
    member.tile = tile;
    member.previous = tile;
    member.route = [...(way?.points ?? []), place];
  }
}

/** What somebody is doing, in words. */
export function describeStaff(state: ParkState, { task, role }: StaffMember): string {
  if (!task) return role === 'entertainer' ? 'Entertaining people' : 'Looking for work';
  switch (task.kind) {
    case 'repair':
    case 'inspect': {
      const object = findObject(state, task.id);
      const name = object ? nameOf(object) : 'a Ride';
      return `${task.kind === 'repair' ? 'Repairing' : 'Inspecting'} ${name}`;
    }
    case 'empty':
      return 'Emptying a bin';
    case 'clean':
      return 'Cleaning a path';
    case 'perform':
      return 'Entertaining a queue';
  }
}
