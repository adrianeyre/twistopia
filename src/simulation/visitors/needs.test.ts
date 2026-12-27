import { describe, expect, it } from 'vitest';
import { STEPS_PER_SECOND } from '../calendar.ts';
import { tileKey } from '../grid.ts';
import { joinQueue, expectedWait } from '../rides/operate.ts';
import { layoutOf } from '../state.ts';
import type { ParkState } from '../state.ts';
import {
  at,
  attractionOf,
  build,
  busyPark,
  lineOf,
  newPark,
  run,
  runUntil,
  send,
} from '../testing/parks.ts';
import { placeOnTile } from './crowd.ts';
import { think, thoughtText, commonThoughts } from './thoughts.ts';
import type { ThoughtKind } from './thoughts.ts';
import type { Visitor } from './visitor.ts';
import { createVisitor } from './visitors.ts';
import { CHOOSING, NEEDS, NEED_NAMES, fitFor } from './needs.ts';
import type { NeedName, Needs } from './needs.ts';

/** A straight path from the gate, long enough to stroll on. */
function quietPark(seed = 5): ParkState {
  const state = newPark(seed);
  send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([32, 57], [32, 40]) });
  return state;
}

/** Puts one Visitor on the path, who stays until the test is over. */
function guest(state: ParkState, needs: Partial<Needs> = {}): Visitor {
  const visitor = createVisitor(state);
  const tile = tileKey({ x: 32, z: 50 });
  Object.assign(visitor, placeOnTile(state, visitor.id, tile), {
    activity: 'walking',
    route: [],
    tile,
    previous: tile,
    goHomeAt: Infinity,
  });
  Object.assign(visitor.needs, { hunger: 0, thirst: 0, tiredness: 0, nausea: 0, toilet: 0 }, needs);
  state.open = true;
  state.entryPrice = 10_000;
  return visitor;
}
const thinks = (visitor: Visitor, kind: ThoughtKind) =>
  visitor.thoughts.some((thought) => thought.kind === kind);

/** What meets each need, and where it stands beside the path. */
const MEETS: Record<NeedName, { kind: 'stall' | 'facility'; definition: string }> = {
  hunger: { kind: 'stall', definition: 'burger-stall' },
  thirst: { kind: 'stall', definition: 'drinks-stall' },
  tiredness: { kind: 'facility', definition: 'bench' },
  nausea: { kind: 'facility', definition: 'first-aid' },
  toilet: { kind: 'facility', definition: 'toilets' },
};

describe('needs', () => {
  it.each(['hunger', 'thirst', 'tiredness', 'toilet'] as const)('%s rises over time', (need) => {
    const state = quietPark();
    const visitor = guest(state);
    run(state, 60);
    expect(visitor.needs[need]).toBeGreaterThan(NEEDS.perMinute[need] * 0.9);
  });

  it('nausea rises after an intense Ride, more than after a gentle one, and wears off', () => {
    const nauseaAfter = (definition: string) => {
      const state = busyPark();
      const id = { gallopers: 1, 'pirate-galleon': 2 }[definition] ?? 0;
      const visitor = guest(state);
      visitor.goal = { kind: 'attraction', id };
      visitor.activity = 'queueing';
      joinQueue(state, id, visitor.id);
      expect(runUntil(state, () => visitor.lastRide === id, 400)).toBe(true);
      const after = visitor.needs.nausea;
      run(state, 30);
      expect(visitor.needs.nausea).toBeLessThan(after);
      return after;
    };
    expect(nauseaAfter('pirate-galleon')).toBeGreaterThan(nauseaAfter('gallopers') * 2);
  });

  it.each(NEED_NAMES)('%s is met, because the Visitor goes to look for it', (need) => {
    const state = quietPark();
    const id = build(state, MEETS[need], at(31, 44, 1));
    const visitor = guest(state, { [need]: 80 });
    expect(layoutOf(state).stall(id)?.entry ?? layoutOf(state).facility(id)?.entry).toBeDefined();
    expect(runUntil(state, () => visitor.needs[need] < 30, 200)).toBe(true);
    expect(state.facilities[id]?.used ?? state.stalls[id]?.sold).toBeGreaterThan(0);
    // They go back to the path afterwards.
    expect(runUntil(state, () => visitor.activity === 'walking', 30)).toBe(true);
  });

  it('that nothing meets lower happiness, and are complained about', () => {
    const missing: Record<NeedName, ThoughtKind> = {
      hunger: 'no-food',
      thirst: 'no-drink',
      tiredness: 'no-bench',
      nausea: 'no-first-aid',
      toilet: 'no-toilet',
    };
    for (const need of NEED_NAMES) {
      const state = quietPark();
      const visitor = guest(state, { [need]: 100 });
      const before = visitor.happiness;
      const isMissed = () => {
        // Nausea would wear off by itself.
        visitor.needs[need] = 100;
        return thinks(visitor, missing[need]);
      };
      expect(runUntil(state, isMissed, 60)).toBe(true);
      expect(visitor.happiness).toBeLessThan(before);
    }
  });

  it('left unmet make a Visitor go home early', () => {
    const state = quietPark();
    const visitor = guest(state, { hunger: 100, thirst: 100, toilet: 100, tiredness: 100 });
    expect(runUntil(state, () => thinks(visitor, 'leaving'), 300)).toBe(true);
    expect(runUntil(state, () => !state.visitors.includes(visitor), 60)).toBe(true);
  });
});

describe('thoughts', () => {
  it('are kept with the newest first, without repeating', () => {
    const state = quietPark();
    const visitor = guest(state);
    expect(think(state, visitor, 'hungry')).toBe(true);
    expect(think(state, visitor, 'hungry')).toBe(false);
    think(state, visitor, 'great-ride', 'Gallopers');
    expect(visitor.thoughts.map(thoughtText)).toEqual(['Gallopers was great.', 'I am hungry.']);
  });

  it('are counted for the whole park, with the most common first', () => {
    const state = quietPark();
    const guests = [guest(state), guest(state), guest(state)];
    for (const visitor of guests) think(state, visitor, 'no-toilet');
    think(state, guests[0] as Visitor, 'entertained');
    expect(commonThoughts(state)).toEqual([
      { text: 'I cannot find a toilet.', good: false, count: 3 },
      { text: 'That entertainer is fun.', good: true, count: 1 },
    ]);
  });
});

describe('what Visitors prefer', () => {
  /** Counts which Rides 300 choices go to, for a Visitor who likes one intensity. */
  const choices = (likes: number) => {
    const state = busyPark();
    run(state, 1);
    const rides = { 1: 0, 2: 0, 3: 0 } as Record<number, number>;
    for (let index = 0; index < 300; index++) {
      const visitor = guest(state);
      Object.assign(visitor, { likes, tolerance: 1.5, tile: tileKey({ x: 20, z: 46 }) });
      Object.assign(visitor, placeOnTile(state, visitor.id, visitor.tile));
      visitor.chooseAt = 0;
      run(state, 1 / STEPS_PER_SECOND);
      if (visitor.goal.kind === 'attraction') {
        rides[visitor.goal.id] = (rides[visitor.goal.id] ?? 0) + 1;
      }
      state.visitors = state.visitors.filter((other) => other !== visitor);
    }
    return rides;
  };

  it('is a Ride near the intensity that they like, and hardly ever one far from it', () => {
    const gentle = choices(1.8);
    expect(gentle[1]).toBeGreaterThan(100);
    expect(gentle[2]).toBeLessThan(10);
    const thrilling = choices(5.2);
    expect(thrilling[2]).toBeGreaterThan(100);
    expect(thrilling[1]).toBeLessThan(15);
  });

  it('varies, so gentle and extreme Rides both find riders', () => {
    const state = newPark();
    const crowd = Array.from({ length: 300 }, () => createVisitor(state));
    for (const intensity of [1.8, 5, 8]) {
      const keen = crowd.filter((visitor) => fitFor(visitor, intensity) > 0.6).length;
      expect(keen).toBeGreaterThan(50);
      expect(keen).toBeLessThan(250);
    }
  });
});

describe('waiting in a queue', () => {
  /** Puts somebody in a queue for a closed Ride, so that nobody ever boards. */
  const waiting = (prepare?: (state: ParkState) => void) => {
    const state = busyPark();
    prepare?.(state);
    const visitor = guest(state);
    visitor.goal = { kind: 'attraction', id: 1 };
    visitor.activity = 'queueing';
    Object.assign(visitor, { patience: 90, happiness: 60 });
    joinQueue(state, 1, visitor.id);
    const runtime = state.attractions[1];
    if (runtime) runtime.lastBoarding = Infinity;
    return { state, visitor };
  };
  const decorate = (state: ParkState) => {
    const spots = Object.entries(state.paths).flatMap(([key, { kind }]) =>
      kind === 'queue' ? [at(Number(key) % 64, Math.floor(Number(key) / 64))] : [],
    );
    const item = { kind: 'scenery', definition: 'queue-bunting' } as const;
    send(state, { type: 'placeMany', item, spots });
  };

  it('lowers happiness, but more slowly with decorations', () => {
    const [plain, pretty] = [waiting(), waiting(decorate)];
    run(plain.state, 60);
    run(pretty.state, 60);
    expect(plain.visitor.happiness).toBeLessThan(55);
    expect(pretty.visitor.happiness).toBeGreaterThan(plain.visitor.happiness + 2);
    expect(pretty.visitor.waited).toBeLessThan(plain.visitor.waited * 0.6);
  });

  it('ends when it has been too long, and they do not go straight back', () => {
    const { state, visitor } = waiting();
    expect(runUntil(state, () => visitor.activity !== 'queueing', 95)).toBe(true);
    expect(thinks(visitor, 'gave-up')).toBe(true);
    expect(state.attractions[1]?.queue).toEqual([]);
    expect(visitor.lastRide).toBe(1);
  });

  it('is not worth it for a queue that is longer than they will stand', () => {
    const state = busyPark();
    run(state, 1);
    const runtime = state.attractions[2];
    if (!runtime) throw new Error('No Ride');
    const short = expectedWait(attractionOf(state, 2), runtime);
    // The line is full, but only of people who are not really there.
    send(state, { type: 'setOpen', id: 1, open: false });
    send(state, { type: 'setOpen', id: 3, open: false });
    const count = (patience: number) => {
      let joined = 0;
      for (let index = 0; index < 60; index++) {
        const visitor = guest(state);
        Object.assign(visitor, { likes: 5, tolerance: 2, patience, chooseAt: 0 });
        runtime.phase = 'running';
        run(state, 1 / STEPS_PER_SECOND);
        if (visitor.goal.kind === 'attraction') joined++;
        state.visitors = state.visitors.filter((other) => other !== visitor);
      }
      return joined;
    };
    expect(expectedWait(attractionOf(state, 2), { ...runtime, phase: 'running' })).toBeGreaterThan(
      short,
    );
    expect(count(CHOOSING.patience.most)).toBeGreaterThan(20);
    expect(count(20)).toBe(0);
  });
});
