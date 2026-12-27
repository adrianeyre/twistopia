import type { Buildable } from '../building/objects.ts';
import { STEPS_PER_MONTH } from '../calendar.ts';
import { createChallenge } from '../challenge.ts';
import type { Command } from '../commands.ts';
import { blueprint, rideDefinition } from '../content/catalogue.ts';
import type { Spot } from '../grid.ts';
import type { ParkState } from '../state.ts';
import { at, build, connect, lineOf, passTest, run, send } from './parks.ts';

/** Players who win each scenario, which proves that it can be done and says how long it takes. */

const MONTH = STEPS_PER_MONTH / 60;

type Watch = (state: ParkState) => void;

/** What a careful Player would do in each scenario, a quarter of a month at a time. */
class CarefulPlayer {
  readonly state: ParkState;
  readonly #plans: [Buildable, Spot][] = [];

  constructor(scenario: string) {
    this.state = createChallenge({ scenario, name: 'Test' });
  }

  do(...commands: Command[]): this {
    for (const command of commands) send(this.state, command);
    return this;
  }
  hire(...roles: ('mechanic' | 'cleaner' | 'entertainer')[]): this {
    return this.do(...roles.map((role) => ({ type: 'hire', role }) as const));
  }
  /** Things to build in order, each as soon as there is money for it. */
  plan(kind: 'ride' | 'stall' | 'facility' | 'blueprint', definition: string, spot: Spot): this {
    this.#plans.push([{ kind, definition }, spot]);
    return this;
  }
  #cost([item]: [Buildable, Spot]): number {
    if (item.kind === 'ride') return rideDefinition(item.definition).cost + 60_000;
    return item.kind === 'blueprint' ? blueprint(item.definition).cost + 60_000 : 130_000;
  }
  build(): void {
    const { state } = this;
    for (let next = this.#plans[0]; next && state.money > this.#cost(next);) {
      this.#plans.shift();
      const id = build(state, ...next);
      const [{ kind }] = next;
      if (kind === 'blueprint') passTest(state, id);
      if (kind === 'ride' || kind === 'blueprint') {
        connect(state, id);
        send(state, { type: 'setOpen', id, open: true });
      }
      next = this.#plans[0];
    }
  }
  /** Plays to the end, and returns the months that it took. */
  play(each?: Watch): number {
    const { state } = this;
    while (state.challenge?.outcome === 'playing') {
      this.build();
      each?.(state);
      run(state, MONTH / 4);
    }
    return (state.challenge?.endedAt ?? 0) / STEPS_PER_MONTH;
  }
}

/** Pays back whatever is left above a safe amount. */
const payBack = (keep: number) => (state: ParkState) => {
  const pennies = Math.min(state.loan, Math.floor((state.money - keep) / 100_000) * 100_000);
  if (pennies > 0) send(state, { type: 'repay', pennies });
};

const ROW = 47;
export const PLAYERS: Readonly<
  Record<string, (watch?: Watch) => { readonly state: ParkState; readonly months: number }>
> = {
  'rusty-sands': (watch) => {
    const player = new CarefulPlayer('rusty-sands');
    player.hire('mechanic', 'cleaner', 'cleaner', 'entertainer');
    player.do(
      { type: 'setEntryPrice', price: 500 },
      { type: 'setPrice', id: 1, price: 600 },
      { type: 'setPrice', id: 2, price: 850 },
      { type: 'setPrice', id: 3, price: 500 },
    );
    player
      .plan('stall', 'drinks-stall', at(30, ROW, 2))
      .plan('facility', 'park-map', at(33, ROW, 2))
      .plan('facility', 'bin', at(25, ROW, 2))
      .plan('facility', 'bin', at(38, ROW, 2))
      .plan('facility', 'toilets', at(28, ROW, 2))
      .plan('facility', 'bench', at(26, ROW, 2))
      .plan('stall', 'drinks-stall', at(20, ROW, 2))
      .plan('facility', 'bench', at(22, ROW, 2))
      .plan('facility', 'bin', at(16, ROW, 2))
      .plan('stall', 'ice-cream-stall', at(18, ROW, 2));
    const months = player.play(watch);
    return { state: player.state, months };
  },
  'empty-field': (watch) => {
    const player = new CarefulPlayer('empty-field');
    const path = lineOf([32, 56], [32, 46], [6, 46], [54, 46]);
    player.do({ type: 'layPath', kind: 'path', level: 0, tiles: path });
    player.hire('mechanic', 'cleaner');
    player
      .plan('ride', 'gallopers', at(26, 37))
      .plan('ride', 'helter-skelter', at(36, 38))
      .plan('stall', 'burger-stall', at(30, ROW, 2))
      .plan('stall', 'drinks-stall', at(34, ROW, 2))
      .plan('facility', 'toilets', at(28, ROW, 2))
      .plan('facility', 'bench', at(27, ROW, 2))
      .plan('ride', 'waltzer', at(42, 37))
      .plan('ride', 'pirate-galleon', at(16, 37))
      .plan('ride', 'teacups', at(9, 37))
      .plan('ride', 'chair-o-planes', at(48, 37))
      .plan('ride', 'sea-horses', at(20, 25))
      .plan('ride', 'dodgems', at(36, 25));
    player.build();
    player.do({ type: 'setParkOpen', open: true });
    const months = player.play(watch);
    return { state: player.state, months };
  },
  'windy-ridge': (watch) => {
    const player = new CarefulPlayer('windy-ridge');
    player.hire('mechanic', 'cleaner');
    player.do({ type: 'borrow', pennies: 800_000 });
    player
      .plan('stall', 'drinks-stall', at(36, ROW, 2))
      .plan('facility', 'park-map', at(33, ROW, 2))
      .plan('facility', 'bin', at(30, ROW, 2))
      .plan('stall', 'burger-stall', at(38, ROW, 2))
      .plan('blueprint', 'timber-fang', at(34, 16))
      .plan('ride', 'chair-o-planes', at(36, 50, 2));
    const months = player.play(watch);
    return { state: player.state, months };
  },
  'hungry-crowd': (watch) => {
    const player = new CarefulPlayer('hungry-crowd');
    player.hire('cleaner', 'cleaner', 'cleaner', 'entertainer', 'entertainer');
    player
      .plan('facility', 'park-map', at(33, ROW, 2))
      .plan('facility', 'bin', at(24, ROW, 2))
      .plan('stall', 'burger-stall', at(30, ROW, 2))
      .plan('stall', 'drinks-stall', at(28, ROW, 2))
      .plan('facility', 'toilets', at(26, ROW, 2))
      .plan('stall', 'souvenir-stall', at(34, ROW, 2))
      .plan('stall', 'hat-stall', at(36, ROW, 2))
      .plan('stall', 'balloon-stall', at(38, ROW, 2))
      .plan('facility', 'bench', at(25, ROW, 2))
      .plan('facility', 'bin', at(40, ROW, 2))
      .plan('facility', 'toilets', at(20, ROW, 2))
      .plan('facility', 'bench', at(42, ROW, 2))
      .plan('facility', 'bin', at(10, ROW, 2))
      .plan('stall', 'burger-stall', at(14, ROW, 2))
      .plan('stall', 'drinks-stall', at(16, ROW, 2))
      .plan('stall', 'souvenir-stall', at(18, ROW, 2))
      .plan('stall', 'chip-stall', at(44, ROW, 2))
      .plan('stall', 'slush-stall', at(46, ROW, 2))
      .plan('stall', 'coconut-shy', at(48, ROW, 2))
      .plan('stall', 'hook-a-duck', at(12, ROW, 2));
    const months = player.play(watch);
    return { state: player.state, months };
  },
  'the-bank-is-calling': (watch) => {
    const player = new CarefulPlayer('the-bank-is-calling');
    const { state } = player;
    player.hire('mechanic', 'cleaner', 'cleaner');
    for (const { id, role } of state.staff) {
      if (role === 'entertainer') send(state, { type: 'dismiss', id });
    }
    player
      .plan('facility', 'park-map', at(33, ROW, 2))
      .plan('facility', 'bin', at(26, ROW, 2))
      .plan('facility', 'bin', at(40, ROW, 2))
      .plan('stall', 'burger-stall', at(30, ROW, 2))
      .plan('facility', 'toilets', at(28, ROW, 2))
      .plan('ride', 'chair-o-planes', at(16, 37))
      .plan('stall', 'souvenir-stall', at(38, ROW, 2))
      .plan('ride', 'helter-skelter', at(10, 49, 2))
      .plan('ride', 'gallopers', at(18, 49, 2));
    player.do({ type: 'setEntryPrice', price: 700 });
    let isBuilt = false;
    const months = player.play((park) => {
      watch?.(park);
      isBuilt ||= park.objects.filter(({ kind }) => kind === 'ride').length >= 5;
      if (isBuilt) payBack(150_000)(park);
    });
    return { state, months };
  },
};
