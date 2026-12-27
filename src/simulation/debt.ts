import { STEPS_PER_MONTH } from './calendar.ts';
import { rulesOf } from './modes.ts';
import { tell } from './news.ts';
import type { ParkState } from './state.ts';

const months = (count: number) => `${count} month${count === 1 ? '' : 's'}`;

/** Whole months left to get out of debt, or undefined if the park is not in danger. */
export function monthsLeft({ mode, belowSince, step }: ParkState): number | undefined {
  const { monthsInDebt } = rulesOf({ mode });
  if (belowSince === null || monthsInDebt === undefined) return undefined;
  return Math.max(0, monthsInDebt - Math.floor((step - belowSince) / STEPS_PER_MONTH));
}

/** Follows how long the balance has been below zero, warns the Player, and ends the park. */
export function stepDebt(state: ParkState): void {
  if (rulesOf(state).monthsInDebt === undefined || state.failed) return;
  if (state.money >= 0) {
    if (state.belowSince !== null) {
      state.belowSince = null;
      tell(state, 'good', 'Your balance is back above zero. The park is safe.');
    }
    return;
  }
  state.belowSince ??= state.step;
  if ((state.step - state.belowSince) % STEPS_PER_MONTH !== 0) return;
  const left = monthsLeft(state) ?? 0;
  if (left > 0) {
    tell(state, 'bad', `Your balance is below zero. You have ${months(left)} to put it right.`);
    return;
  }
  state.failed = true;
  state.speed = 'paused';
  tell(state, 'bad', 'The park has run out of money and has closed for good.');
}
