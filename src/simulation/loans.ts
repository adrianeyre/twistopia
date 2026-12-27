import { formatMoney, post } from './money.ts';
import { rulesOf } from './modes.ts';
import type { ParkState } from './state.ts';

export const monthlyInterest = (owed: number, monthlyRate: number): number =>
  Math.round(owed * monthlyRate);

function amountProblem(state: ParkState, pennies: number): string | undefined {
  const { step } = rulesOf(state).loan;
  return Number.isInteger(pennies) &&
    pennies > 0 &&
    (pennies % step === 0 || pennies === state.loan)
    ? undefined
    : `Choose an amount in steps of ${formatMoney(step)}.`;
}

export function borrow(state: ParkState, pennies: number): string | undefined {
  const { limit } = rulesOf(state).loan;
  const problem = amountProblem(state, pennies);
  if (problem) return problem;
  if (state.loan + pennies > limit) return `You can owe ${formatMoney(limit)} at most.`;
  state.loan += pennies;
  post(state, 'borrowed', pennies);
  return undefined;
}

/** Loans can be paid back early, and doing so costs nothing extra. */
export function repay(state: ParkState, pennies: number): string | undefined {
  const problem = amountProblem(state, pennies);
  if (problem) return problem;
  if (pennies > state.loan) return `You only owe ${formatMoney(state.loan)}.`;
  if (pennies > state.money) return `You need ${formatMoney(pennies)} for that.`;
  state.loan -= pennies;
  post(state, 'repaid', -pennies);
  return undefined;
}

export function chargeInterest(state: ParkState): void {
  post(state, 'interest', -monthlyInterest(state.loan, rulesOf(state).loan.monthlyRate));
}
