import { describe, expect, it } from 'vitest';
import { STEPS_PER_MONTH } from '../calendar.ts';
import { QUEUE_SPACING } from '../building/layout.ts';
import { pathHeight } from '../building/paths.ts';
import { capacityOf } from '../building/objects.ts';
import { AVATAR, findObject, layoutOf } from '../state.ts';
import type { ParkState } from '../state.ts';
import { stepSimulation } from '../step.ts';
import { attractionOf, busyPark, lineOf, newPark, run, runUntil, send } from '../testing/parks.ts';
import { MOST_VISITORS, createVisitor, welcomeVisitors } from './visitors.ts';

/** Brings a crowd in through the gate, a few at a time. */
function fill(state: ParkState, count: number): void {
  while (state.visitors.length < count) {
    createVisitor(state);
    for (let step = 0; step < 6; step++) stepSimulation(state);
  }
}

/** Visitors who are walking but are not on a path. */
const strays = ({ visitors, paths }: ParkState) =>
  visitors.filter(
    ({ activity, x, z }) => activity === 'walking' && pathHeight(paths, x, z) === undefined,
  );

describe('coming and going', () => {
  it('brings Visitors in at the gate, only while the park is open', () => {
    const state = newPark();
    run(state, 60);
    expect(state.visitors).toEqual([]);
    send(state, { type: 'setParkOpen', open: true });
    run(state, 60);
    expect(state.visitors.length).toBeGreaterThan(5);
    expect(state.visitors.some(({ activity }) => activity === 'walking')).toBe(true);
  });

  it('sends everybody home through the gate when the park closes', () => {
    const state = busyPark();
    run(state, 120);
    expect(state.visitors.length).toBeGreaterThan(60);
    send(state, { type: 'setParkOpen', open: false });
    let lastSeen = state.visitors;
    const isEmpty = () => {
      if (state.visitors.length > 0) lastSeen = [...state.visitors];
      return state.visitors.length === 0;
    };
    expect(runUntil(state, isEmpty, 400)).toBe(true);
    expect(lastSeen.every(({ activity, z }) => activity === 'departing' && z > 95)).toBe(true);
  });

  it('sends each Visitor home after a while, even if the park stays open', () => {
    const state = busyPark();
    run(state, 60);
    const early = state.visitors.slice(0, 20).map(({ id }) => id);
    run(state, 900);
    expect(state.visitors.filter(({ id }) => early.includes(id))).toEqual([]);
    expect(state.visitors.length).toBeGreaterThan(50);
  });
});

describe('a crowd of 500', () => {
  it('spends an in-game day, and more, with nobody stuck off a path', () => {
    const state = busyPark();
    fill(state, 500);
    expect(state.visitors).toHaveLength(500);
    const day = Math.ceil(STEPS_PER_MONTH / 28);
    const travelled = new Map(state.visitors.map(({ id, walked }) => [id, walked]));
    for (let step = 0; step < day * 4; step++) {
      const before = step % 20 === 0 ? state.visitors.map(({ id, x, z }) => ({ id, x, z })) : [];
      stepSimulation(state);
      if (step % 20 !== 0) continue;
      expect(strays(state)).toEqual([]);
      // Movement is smooth: nobody walks further than their pace allows.
      const now = new Map(state.visitors.map((visitor) => [visitor.id, visitor]));
      for (const { id, x, z } of before) {
        const visitor = now.get(id);
        if (visitor?.activity !== 'walking') continue;
        expect(Math.hypot(visitor.x - x, visitor.z - z)).toBeLessThan(0.05);
      }
    }
    const idle = state.visitors.filter(
      ({ id, walked, activity }) =>
        activity === 'walking' && walked - (travelled.get(id) ?? 0) < 5 && travelled.has(id),
    );
    expect(idle).toEqual([]);
  });
});

describe('losing the path underfoot', () => {
  it('walks everybody back to a path that joins the gate', () => {
    const state = busyPark();
    run(state, 150);
    send(state, { type: 'deletePath', tiles: lineOf([12, 46], [28, 46]) });
    expect(state.visitors.some(({ activity }) => activity === 'returning')).toBe(true);
    run(state, 90);
    expect(strays(state)).toEqual([]);
    const { connected } = layoutOf(state);
    for (const { activity, tile } of state.visitors) {
      if (activity === 'walking') expect(connected.has(tile)).toBe(true);
    }
  });

  it('copes with every path going at once, except the gate', () => {
    const state = busyPark();
    run(state, 150);
    send(state, { type: 'deletePath', tiles: Object.keys(state.paths).map(Number) });
    run(state, 700);
    expect(strays(state)).toEqual([]);
    expect(Object.keys(state.paths)).toHaveLength(1);
  });
});

describe('queueing and riding', () => {
  const queueOf = (state: ParkState, id: number) => state.attractions[id]?.queue ?? [];

  it('keeps everybody in order, apart, and within the length of the line', () => {
    const state = busyPark();
    let order: number[] = [];
    let longest = 0;
    for (let step = 0; step < 60 * 240; step++) {
      stepSimulation(state);
      const queue = queueOf(state, 1);
      const names = queue.map(({ who }) => who);
      // Whoever was there before is still in the same order. People only leave from the front.
      const still = order.filter((who) => names.includes(who));
      expect(names.slice(0, still.length)).toEqual(still);
      queue.forEach(({ at }, index) => {
        const ahead = queue[index - 1];
        if (ahead) expect(at - ahead.at).toBeGreaterThan(QUEUE_SPACING * 0.85);
      });
      order = names;
      longest = Math.max(longest, queue.length);
    }
    const capacity = layoutOf(state).attraction(1)?.line.capacity ?? 0;
    expect(longest).toBeGreaterThan(5);
    expect(longest).toBeLessThanOrEqual(capacity);
  });

  it('never seats more than the capacity, or two people in one seat', () => {
    const state = busyPark();
    const fullest = new Map<number, number>();
    for (let step = 0; step < 60 * 300; step++) {
      stepSimulation(state);
      for (const id of [1, 2, 3]) {
        const riders = state.attractions[id]?.riders ?? [];
        expect(new Set(riders.map(({ seat }) => seat)).size).toBe(riders.length);
        expect(riders.length).toBeLessThanOrEqual(capacityOf(attractionOf(state, id)));
        fullest.set(id, Math.max(fullest.get(id) ?? 0, riders.length));
      }
    }
    expect(Math.min(...fullest.values())).toBeGreaterThan(8);
  });

  it('lets riders out by the exit', () => {
    const state = busyPark();
    const leaving = () =>
      state.visitors.find(({ activity, lastRide }) => activity === 'alighting' && lastRide !== 3);
    expect(runUntil(state, () => leaving() !== undefined, 200)).toBe(true);
    const rider = leaving();
    const layout = layoutOf(state).attraction(rider?.lastRide ?? 0);
    expect(rider?.tile).toBe(layout?.exit);
    expect(rider?.route).toContainEqual(layout?.doorways?.exit.gate);
    runUntil(state, () => rider?.activity === 'walking', 30);
    expect(rider?.activity).toBe('walking');
  });

  it.each(['closing', 'deleting'] as const)(
    '%s a Ride with a full queue frees everybody',
    (how) => {
      const state = busyPark();
      const isBusy = () => {
        const { queue = [], riders = [], phase } = state.attractions[2] ?? {};
        const capacity = layoutOf(state).attraction(2)?.line.capacity;
        return phase === 'running' && queue.length === capacity && riders.length > 5;
      };
      expect(runUntil(state, isBusy, 600)).toBe(true);
      const people = [
        ...queueOf(state, 2).map(({ who }) => who),
        ...(state.attractions[2]?.riders ?? []).map(({ who }) => who),
      ];
      send(
        state,
        how === 'closing' ? { type: 'setOpen', id: 2, open: false } : { type: 'delete', id: 2 },
      );
      expect(queueOf(state, 2)).toEqual([]);
      run(state, 120);
      expect(state.attractions[2]?.riders ?? []).toEqual([]);
      for (const visitor of state.visitors.filter(({ id }) => people.includes(id))) {
        expect(['queueing', 'riding', 'boarding'].includes(visitor.activity)).toBe(
          [1, 3].some((id) =>
            [...queueOf(state, id), ...(state.attractions[id]?.riders ?? [])].some(
              ({ who }) => who === visitor.id,
            ),
          ),
        );
      }
      expect(strays(state)).toEqual([]);
      expect(people).not.toContain(AVATAR);
    },
  );

  it('does not send anybody to a Ride that is closed or not connected', () => {
    const state = busyPark();
    send(state, { type: 'setOpen', id: 1, open: false });
    const exit = layoutOf(state).attraction(2)?.exit as number;
    send(state, { type: 'deletePath', tiles: [exit] });
    run(state, 240);
    expect(state.attractions[1]?.cycles).toBe(0);
    expect(state.attractions[2]?.cycles).toBe(0);
    expect(state.attractions[3]?.cycles).toBeGreaterThan(5);
    expect(findObject(state, 2)).toBeDefined();
  });
});

describe('a park that everybody wants to visit', () => {
  it('fills up to 2,000 Visitors, and never lets in one more', () => {
    const state = busyPark();
    // Many more Rides than any crowd could need.
    const [first] = state.objects.filter(({ kind }) => kind === 'ride');
    if (!first) throw new Error('The park has no Rides');
    const more = Array.from({ length: 300 }, (_, index) => ({ ...first, id: 90_000 + index }));
    state.objects = [...state.objects, ...more];
    let most = 0;
    for (let turn = 0; turn < 60_000; turn++) {
      welcomeVisitors(state);
      most = Math.max(most, state.visitors.length);
    }
    expect(MOST_VISITORS).toBe(2_000);
    expect(most).toBe(MOST_VISITORS);
  });
});
