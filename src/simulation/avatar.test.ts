import { describe, expect, it } from 'vitest';
import { applyCommand } from './commands.ts';
import { RIDES } from './content/catalogue.ts';
import { isQueueFull } from './rides/operate.ts';
import { endSeat } from './rides/seats.ts';
import { AVATAR } from './state.ts';
import type { ParkState } from './state.ts';
import { stepSimulation } from './step.ts';
import { rideSubject } from './testing/place-and-ride.ts';
import {
  at,
  attractionOf,
  build,
  busyPark,
  connect,
  lineOf,
  newPark,
  passTest,
  run,
  runUntil,
  send,
} from './testing/parks.ts';

const isRiding = (state: ParkState) => () => state.avatar.status === 'riding';
const isWalking = (state: ParkState) => () => state.avatar.status === 'walking';

function parkWithCoaster(): ParkState {
  const state = busyPark();
  const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
  passTest(state, id);
  connect(state, id);
  send(state, { type: 'setOpen', id, open: true });
  return state;
}
const COASTER = 7;

describe('the Avatar in a queue', () => {
  it('takes a real place, behind those in front and ahead of those behind', () => {
    const state = busyPark();
    const queue = () => state.attractions[2]?.queue ?? [];
    expect(runUntil(state, () => queue().length >= 3, 300)).toBe(true);
    const ahead = queue().map(({ who }) => who);
    send(state, { type: 'joinQueue', id: 2, seat: 'front' });
    expect(queue().map(({ who }) => who)).toEqual([...ahead, AVATAR]);
    const isFollowed = () => queue().findIndex(({ who }) => who === AVATAR) < queue().length - 1;
    expect(runUntil(state, () => isFollowed() || isRiding(state)(), 300)).toBe(true);
    expect(runUntil(state, isRiding(state), 300)).toBe(true);
    // Everybody who was in front has boarded or left.
    expect(queue().filter(({ who }) => ahead.includes(who))).toEqual([]);
  });

  it('can leave at any time', () => {
    const state = busyPark();
    run(state, 90);
    send(state, { type: 'joinQueue', id: 1, seat: 'front' });
    run(state, 1);
    send(state, { type: 'leaveQueue' });
    expect(state.avatar).toEqual({ status: 'walking' });
    expect(state.attractions[1]?.queue.some(({ who }) => who === AVATAR)).toBe(false);
  });

  it('cannot join a closed Ride or two queues at once, but may wait behind a full line', () => {
    const state = busyPark();
    send(state, { type: 'joinQueue', id: 1, seat: 'front' });
    expect(applyCommand(state, { type: 'joinQueue', id: 2, seat: 'front' })).toMatch(/already/);
    send(state, { type: 'leaveQueue' });
    send(state, { type: 'setOpen', id: 3, open: false });
    expect(applyCommand(state, { type: 'joinQueue', id: 3, seat: 'front' })).toMatch(/closed/);
    const full = () => (state.attractions[2]?.queue.length ?? 0) >= 12;
    expect(runUntil(state, full, 600)).toBe(true);
    // It may still stand behind a full line. Visitors may not.
    send(state, { type: 'joinQueue', id: 2, seat: 'front' });
    expect(state.attractions[2]?.queue.at(-1)?.who).toBe(AVATAR);
  });
});

describe('the Avatar on a Ride', () => {
  it.each([1, 2, 3, COASTER])('rides number %i from start to finish, and can skip', (id) => {
    const state = parkWithCoaster();
    send(state, { type: 'joinQueue', id, seat: 'back' });
    expect(runUntil(state, isRiding(state), 300)).toBe(true);
    expect(runUntil(state, isWalking(state), 300)).toBe(true);

    // Visitors may have filled the queue in the meantime.
    expect(runUntil(state, () => !isQueueFull(state, id), 300)).toBe(true);
    send(state, { type: 'joinQueue', id, seat: 'front' });
    expect(runUntil(state, isRiding(state), 300)).toBe(true);
    run(state, 8);
    send(state, { type: 'skipRide' });
    expect(state.avatar).toEqual({ status: 'walking' });
    expect(state.attractions[id]?.riders.some(({ who }) => who === AVATAR)).toBe(false);
  });

  const inBusyPark = ['gallopers', 'pirate-galleon', 'helter-skelter'];
  const covered = new Set(
    RIDES.filter(({ id }) => inBusyPark.includes(id)).map(({ engine }) => engine),
  );
  const others = RIDES.filter(
    ({ engine }, index) =>
      !covered.has(engine) && index === RIDES.findIndex((ride) => ride.engine === engine),
  );
  it.each(others)('rides the $name, whose engine the park above has not got', (ride) => {
    for (const isSkipping of [false, true]) {
      const { item, spot } = rideSubject(ride);
      const state = newPark();
      const tiles = lineOf([32, 63], [32, 57], [12, 57]);
      send(state, { type: 'layPath', kind: 'path', level: 0, tiles });
      const id = build(state, item, spot);
      connect(state, id, 3);
      send(state, { type: 'setOpen', id, open: true });
      send(state, { type: 'joinQueue', id, seat: 'front' });
      expect(runUntil(state, isRiding(state), 300)).toBe(true);
      if (isSkipping || ride.interior) {
        run(state, 8);
        send(state, { type: 'skipRide' });
      }
      expect(runUntil(state, isWalking(state), 300)).toBe(true);
    }
  });

  it.each(['front', 'back'] as const)('gets the %s seat it asked for', (seat) => {
    const state = parkWithCoaster();
    run(state, 120);
    send(state, { type: 'joinQueue', id: COASTER, seat });
    expect(runUntil(state, isRiding(state), 400)).toBe(true);
    expect(state.avatar).toMatchObject({
      status: 'riding',
      seat: endSeat(attractionOf(state, COASTER), seat),
    });
  });

  it('gets off safely if the Ride is closed or deleted', () => {
    for (const command of [
      { type: 'setOpen', id: 2, open: false },
      { type: 'delete', id: 2 },
    ] as const) {
      const state = busyPark();
      send(state, { type: 'joinQueue', id: 2, seat: 'front' });
      expect(runUntil(state, isRiding(state), 200)).toBe(true);
      run(state, 12);
      send(state, command);
      expect(runUntil(state, isWalking(state), 120)).toBe(true);
    }
  });
});

describe('the Avatar never affects income', () => {
  it('takes from Stalls and rides for free, with no trace in the balance or the report', () => {
    const state = parkWithCoaster();
    // With no Visitors, any change to the money would have to come from the Avatar.
    send(state, { type: 'setParkOpen', open: false });
    expect(runUntil(state, () => state.visitors.length === 0, 600)).toBe(true);
    let running = 0;
    const others = () => {
      const { running: spent, ...rest } = state.report.reduce(
        (sum, { totals }) => {
          for (const key of Object.keys(sum) as (keyof typeof sum)[]) sum[key] += totals[key];
          return sum;
        },
        { entry: 0, rides: 0, stalls: 0, salvage: 0, building: 0, running: 0, stock: 0 },
      );
      running = spent;
      return rest;
    };
    const before = others();
    const balance = state.money - running;
    for (const id of [4, 5, 6]) send(state, { type: 'takeItem', id });
    expect(state.avatarItems.hand?.product).toBe('drinks-stall');
    for (const id of [1, 2, 3, COASTER]) {
      send(state, { type: 'joinQueue', id, seat: 'front' });
      expect(runUntil(state, isRiding(state), 60)).toBe(true);
      expect(runUntil(state, isWalking(state), 200)).toBe(true);
    }
    expect(others()).toEqual(before);
    expect(state.money - running).toBe(balance);
    expect(Object.values(state.stalls).some(({ sold }) => sold < 0)).toBe(false);
  });

  it('cannot take anything from a closed Stall', () => {
    const state = busyPark();
    send(state, { type: 'setOpen', id: 4, open: false });
    expect(applyCommand(state, { type: 'takeItem', id: 4 })).toMatch(/closed/);
    stepSimulation(state);
    expect(state.avatarItems).toEqual({});
  });
});
