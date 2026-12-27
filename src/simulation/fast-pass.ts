import { post } from './money.ts';
import { AVATAR } from './state.ts';
import type { ParkState, QueuePlace } from './state.ts';
import { visitorOf } from './visitors/crowd.ts';
import { CHOOSING, within } from './visitors/needs.ts';
import { think } from './visitors/thoughts.ts';
import type { Visitor } from './visitors/visitor.ts';

/**
 * The paid fast pass. Visitors buy one at the gate, and then go in front of others in every queue.
 * It earns money, and shortens the wait of whoever has one, but everybody whom they pass is a
 * little less happy for it.
 */

export interface FastPass {
  /** Pennies, or null while the park sells none. */
  readonly price: number | null;
  /** How many have been sold this month. */
  readonly sold: number;
}

/** Every setting for fast passes, and the only place to change them. */
export const FAST_PASS = {
  /** The first price offered to the Player, in pennies. */
  usualPrice: 1_000,
  /** What a Visitor of average generosity and patience pays, in pennies. */
  worth: 1_300,
  /** Money that a Visitor keeps for the rest of the visit, as a share of what they came with. */
  keepsBack: 0.55,
  /** At least this many people without a pass go between two who have one. */
  between: 1,
  /** Happiness lost by somebody each time that a pass takes a person past them. */
  overtaken: -1.6,
  /** How long a wait feels to somebody with a pass who is choosing a Ride, where 1 is all of it. */
  wait: 0.5,
} as const;

/** The most that a Visitor pays for a pass. The less patient they are, the more it is worth. */
export function passWorth({ generosity, patience }: Visitor): number {
  const { least, most } = CHOOSING.patience;
  const hurry = 1.35 - (0.7 * (patience - least)) / (most - least);
  return Math.round(FAST_PASS.worth * generosity * hurry);
}

/** Offers a pass to somebody who has just paid to come in. */
export function offerPass(state: ParkState, visitor: Visitor): void {
  const { price, sold } = state.fastPass;
  if (price === null || price > passWorth(visitor)) return;
  if (price > visitor.money * (1 - FAST_PASS.keepsBack)) return;
  visitor.money -= price;
  visitor.fastPass = true;
  post(state, 'passes', price);
  state.fastPass = { price, sold: sold + 1 };
}

const hasPass = (state: ParkState, who: number): boolean =>
  who !== AVATAR && visitorOf(state, who)?.fastPass === true;

/** The place in a queue that somebody with a pass takes, counting from 0 at the front. */
export function passPlace(state: ParkState, queue: readonly QueuePlace[]): number {
  let last = -1;
  queue.forEach(({ who }, index) => {
    if (hasPass(state, who)) last = index;
  });
  // The first person may already be on the way to a seat, so nobody goes in front of them.
  return Math.min(queue.length, Math.max(1, last + 1 + FAST_PASS.between));
}

/** Everybody who has just been passed feels it, unless they paid for a pass as well. */
export function upsetThoseBehind(state: ParkState, queue: readonly QueuePlace[]): void {
  for (const { who } of queue) {
    const visitor = who === AVATAR ? undefined : visitorOf(state, who);
    if (!visitor || visitor.fastPass) continue;
    visitor.happiness = within(visitor.happiness + FAST_PASS.overtaken);
    think(state, visitor, 'overtaken');
  }
}

export function setFastPass(state: ParkState, price: number | null): void {
  state.fastPass = { ...state.fastPass, price };
}
