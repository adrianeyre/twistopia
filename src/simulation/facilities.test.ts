import { describe, expect, it } from 'vitest';
import { FACILITIES } from './content/catalogue.ts';
import { tileKey } from './grid.ts';
import { SERVICES } from './services.ts';
import type { Service } from './services.ts';
import { layoutOf } from './state.ts';
import type { ParkState } from './state.ts';
import { at, build, busyPark, lineOf, newPark, run, runUntil, send } from './testing/parks.ts';
import { SERVICE_SETTINGS } from './visitors/needs.ts';
import { think } from './visitors/thoughts.ts';
import { fancyOf, hardinessOf } from './visitors/visitor.ts';
import type { Visitor } from './visitors/visitor.ts';
import { createVisitor } from './visitors/visitors.ts';

const park = () => {
  const state = newPark(3);
  send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([32, 57], [32, 40]) });
  return state;
};
/** Somebody on the path with a wrapper in their hand. */
const litterer = (state: ParkState) => {
  const visitor = createVisitor(state);
  const tile = tileKey({ x: 32, z: 50 });
  Object.assign(visitor, layoutOf(state).middleOf(tile), {
    ...{ activity: 'walking', route: [], tile, previous: tile, goHomeAt: Infinity },
    carrying: { product: 'burger-stall', until: state.step + 1 },
  });
  state.open = true;
  state.entryPrice = 10_000;
  return visitor;
};

describe('Facilities', () => {
  it('can all be placed facing a path, and used', () => {
    expect(new Set(FACILITIES.map(({ serves }) => serves))).toEqual(new Set(Object.keys(SERVICES)));
    const state = busyPark();
    FACILITIES.forEach(({ id }, index) => {
      // The path from the gate comes through the middle of the row.
      const x = 20 + index + (20 + index >= 32 ? 1 : 0);
      build(state, { kind: 'facility', definition: id }, at(x, 47, 2));
    });
    const ids = state.objects.filter(({ kind }) => kind === 'facility').map(({ id }) => id);
    for (const id of ids) expect(layoutOf(state).facility(id)?.warnings).toEqual([]);
    send(state, { type: 'hire', role: 'mechanic' });
    // Something to put in a locker, and somebody who has nearly run out of money.
    build(state, { kind: 'stall', definition: 'souvenir-stall' }, at(45, 45));
    run(state, 60);
    for (const visitor of state.visitors.slice(0, 10)) visitor.money = 500;
    const isUsed = () => ids.every((id) => (state.facilities[id]?.used ?? 0) > 0);
    expect(runUntil(state, isUsed, 900)).toBe(true);
    // Taking them away sends everybody who is using them back to the path.
    for (const id of ids) send(state, { type: 'delete', id });
    expect(
      state.visitors.some(({ activity }) => ['using', 'sitting', 'inside'].includes(activity)),
    ).toBe(false);
  });

  it('keep the paths clean where there is a bin', () => {
    const state = park();
    const visitor = litterer(state);
    expect(runUntil(state, () => Object.keys(state.litter).length > 0, 60)).toBe(true);
    expect(visitor.thoughts.map(({ kind }) => kind)).toContain('no-bin');

    const tidy = park();
    for (const z of [42, 45, 48, 51])
      build(tidy, { kind: 'facility', definition: 'bin' }, at(31, z, 1));
    litterer(tidy);
    run(tidy, 60);
    expect(tidy.litter).toEqual({});
    expect(Object.values(tidy.facilities).reduce((sum, { rubbish }) => sum + rubbish, 0)).toBe(1);
  });

  it('lose their use when a bin is full', () => {
    const state = park();
    const bins = [42, 45, 48, 51].map((z) =>
      build(state, { kind: 'facility', definition: 'bin' }, at(31, z, 1)),
    );
    for (const id of bins) Object.assign(state.facilities[id] ?? {}, { rubbish: 20 });
    litterer(state);
    expect(runUntil(state, () => Object.keys(state.litter).length > 0, 60)).toBe(true);
  });

  it('matter, because litter makes Visitors less happy', () => {
    const [clean, dirty] = [park(), park()];
    dirty.litter = Object.fromEntries(
      lineOf([32, 57], [32, 40]).map((key) => [key, { litter: 3, sick: 1 }]),
    );
    const [a, b] = [litterer(clean), litterer(dirty)];
    run(clean, 20);
    run(dirty, 20);
    expect(b.happiness).toBeLessThan(a.happiness - 10);
  });

  it('show Visitors the way to Rides that are far off', () => {
    const rides = (withMap: boolean) => {
      const state = newPark(9);
      const way = lineOf([32, 57], [32, 50], [2, 50], [2, 20], [32, 20]);
      send(state, { type: 'layPath', kind: 'path', level: 0, tiles: way });
      const id = build(state, { kind: 'ride', definition: 'gallopers' }, at(28, 14));
      const doors = layoutOf(state).attraction(id)?.doorways;
      if (!doors) throw new Error('No doors');
      for (const { tile } of [doors.exit, doors.entrance]) {
        const column = lineOf([tile.x, tile.z], [tile.x, 20]);
        send(state, { type: 'layPath', kind: 'path', level: 0, tiles: column });
      }
      if (withMap) build(state, { kind: 'facility', definition: 'park-map' }, at(31, 55, 1));
      send(state, { type: 'setOpen', id, open: true });
      const crowd = Array.from({ length: 40 }, () => litterer(state));
      for (const visitor of crowd) Object.assign(visitor, { carrying: null, likes: 2 });
      let going = new Set<number>();
      for (let second = 0; second < 40; second++) {
        run(state, 1);
        const keen = crowd.filter(({ goal }) => goal.kind === 'attraction').map((each) => each.id);
        going = new Set([...going, ...keen]);
      }
      return going.size;
    };
    expect(rides(false)).toBe(0);
    expect(rides(true)).toBeGreaterThan(5);
  });
});

/** A step that no test reaches. */
const FAR_OFF = 1e9;

const setWeather = (state: ParkState, kind: 'sunny' | 'rainy') => {
  state.weather = Array.from({ length: 4 }, () => ({ kind, until: FAR_OFF }));
};

/** One Facility of a kind beside a straight path, with a contented Visitor in front of it. */
function parkWith(serves: Service, change: (visitor: Visitor, state: ParkState) => void) {
  const state = park();
  const { id: definition } = FACILITIES.find((each) => each.serves === serves) ?? { id: '' };
  const id = build(state, { kind: 'facility', definition }, at(31, 48, 1));
  setWeather(state, 'sunny');
  const visitor = litterer(state);
  Object.assign(visitor, { carrying: null, goHomeAt: FAR_OFF, happiness: 70, money: 9_000 });
  Object.assign(visitor, { knowsPark: true, pace: 1.6 });
  Object.assign(visitor.needs, { hunger: 0, thirst: 0, tiredness: 0, nausea: 0, toilet: 0 });
  change(visitor, state);
  const facility = state.facilities[id];
  if (!facility) throw new Error('It has no state');
  return { state, visitor, facility };
}

/** Makes the first Visitor one of those whose nature a test needs, since that comes with a number. */
const someone = (state: ParkState, visitor: Visitor, isRight: (id: number) => boolean) => {
  let id = visitor.id;
  while (!isRight(id)) id++;
  Object.assign(visitor, { id });
  state.nextVisitor = id + 1;
};

describe('each kind of service', () => {
  const SET = SERVICE_SETTINGS;
  interface Case {
    readonly serves: Service;
    /** Makes somebody who wants it. */
    readonly wants: (visitor: Visitor, state: ParkState) => void;
    /** Checks what it did for them. */
    readonly after: (visitor: Visitor, state: ParkState) => void;
  }
  const cases: readonly Case[] = [
    {
      serves: 'water',
      wants: ({ needs }) => void (needs.thirst = 70),
      after: ({ needs }) => {
        expect(needs.thirst).toBeLessThan(45);
        expect(needs.toilet).toBeGreaterThanOrEqual(SET.water.toilet);
      },
    },
    {
      serves: 'picnic',
      wants: (visitor, state) => {
        visitor.carrying = { product: 'burger-stall', until: state.step + 3_000 };
        visitor.needs.tiredness = 45;
      },
      after: ({ needs, happiness }) => {
        expect(needs.tiredness).toBeLessThan(10);
        expect(happiness).toBeGreaterThan(70);
      },
    },
    {
      serves: 'cash',
      wants: (visitor) => void (visitor.money = 200),
      after: ({ money }) => expect(money).toBe(200 + SET.cash.pennies),
    },
    {
      serves: 'shelter',
      wants: (visitor, state) => {
        setWeather(state, 'rainy');
        someone(state, visitor, (id) => hardinessOf(id) < 0.2);
        visitor.happiness = 50;
      },
      after: ({ happiness }) => expect(happiness).toBeGreaterThan(50),
    },
    {
      serves: 'lockers',
      wants: (visitor) => {
        visitor.keeps = { arm: 'souvenir-stall', head: 'hat-stall' };
        visitor.needs.tiredness = 30;
      },
      after: ({ keeps, needs }) => {
        expect(keeps).toEqual({ head: 'hat-stall' });
        expect(needs.tiredness).toBeLessThan(20);
      },
    },
    {
      serves: 'cooling',
      wants: ({ needs }) => void (needs.thirst = 40),
      after: ({ needs, happiness }) => {
        expect(needs.thirst).toBeLessThan(30);
        expect(happiness).toBeGreaterThan(70);
      },
    },
    {
      serves: 'quiet',
      wants: (visitor) => void (visitor.happiness = 35),
      after: ({ happiness }) => {
        expect(happiness).toBeGreaterThan(50);
        expect(happiness).toBeLessThanOrEqual(SET.quiet.most);
      },
    },
    {
      serves: 'help',
      wants: (visitor, state) => {
        for (const kind of ['no-bin', 'litter', 'hungry'] as const) think(state, visitor, kind);
        visitor.knowsPark = false;
      },
      after: ({ happiness, thoughts, knowsPark }) => {
        expect(happiness).toBeGreaterThan(75);
        expect(thoughts).toEqual([]);
        expect(knowsPark).toBe(true);
      },
    },
    {
      serves: 'charging',
      wants: (visitor, state) => {
        someone(state, visitor, (id) => fancyOf(id, 'phone') < SET.charging.share);
        visitor.goHomeAt = state.step + 40 * 60;
      },
      after: ({ goHomeAt }) => expect(goHomeAt).toBeGreaterThanOrEqual(100 * 60),
    },
    {
      serves: 'spa',
      wants: (visitor) => void (visitor.pace = 1.3),
      after: ({ pace }) => expect(pace).toBe(SET.spa.pace),
    },
  ];

  it.each(cases)(
    'brings somebody to $serves who wants it, and helps',
    ({ serves, wants, after }) => {
      const { state, visitor, facility } = parkWith(serves, wants);
      expect(runUntil(state, () => facility.used > 0, 60)).toBe(true);
      after(visitor, state);
    },
  );

  it.each(cases)('is left alone by somebody with no use for $serves', ({ serves }) => {
    const { state, facility } = parkWith(serves, () => undefined);
    run(state, 30);
    expect(facility.used).toBe(0);
  });

  it('pays the park for what is recycled, from further off than a bin', () => {
    const { state, visitor, facility } = parkWith('recycling', (someoneWithRubbish, { step }) => {
      someoneWithRubbish.carrying = { product: 'burger-stall', until: step + 1 };
    });
    const { money, happiness } = { money: state.money, happiness: visitor.happiness };
    expect(runUntil(state, () => facility.rubbish > 0, 90)).toBe(true);
    expect(state.litter).toEqual({});
    expect(state.report.at(-1)?.totals.salvage).toBe(SET.recycling.worth);
    expect(visitor.happiness).toBeGreaterThan(happiness - 1);
    expect(state.money).toBeLessThanOrEqual(money + SET.recycling.worth);
    expect(SET.recycling.reach).toBeGreaterThan(SET.litter.reach);
  });

  it('keeps nobody under a shelter who has a hat that keeps the rain off', () => {
    const { state, facility } = parkWith('shelter', (visitor, rainy) => {
      setWeather(rainy, 'rainy');
      someone(rainy, visitor, (id) => hardinessOf(id) < 0.2);
      visitor.keeps = { head: 'umbrella-stall' };
    });
    run(state, 30);
    expect(facility.used).toBe(0);
  });

  it('turns people round where a place says so', () => {
    const headings = (['picnic', 'spa'] as const).map((serves) => {
      const { state, visitor } = parkWith(serves, (guest, { step }) => {
        guest.pace = 1.3;
        guest.needs.tiredness = 45;
        guest.carrying = { product: 'burger-stall', until: step + 9_000 };
      });
      expect(runUntil(state, () => visitor.activity === 'sitting', 60)).toBe(true);
      return visitor.heading;
    });
    // The first place at the table looks away from the path, and the one at the spa towards it.
    expect(Math.cos((headings[0] ?? 0) - (headings[1] ?? 0))).toBeCloseTo(-1);
  });
});
