import { runningCostOf } from './building/objects.ts';
import { daysInMonth, isNewDay, monthNumber } from './calendar.ts';
import { stepChallenge } from './challenge.ts';
import { applyCommand } from './commands.ts';
import type { Command } from './commands.ts';
import { stepDebt } from './debt.ts';
import { stepFacilities } from './facilities.ts';
import { stepFireworks } from './fireworks.ts';
import { chargeInterest } from './loans.ts';
import { post } from './money.ts';
import { stepResearch } from './research.ts';
import { stepAttractions } from './rides/operate.ts';
import { wearRides } from './rides/reliability.ts';
import { payWages, stepStaff } from './staff/staff.ts';
import { deliverStock, stepStalls } from './stalls.ts';
import { buildingsOf } from './state.ts';
import type { ParkState } from './state.ts';
import { stepFeelings } from './visitors/feelings.ts';
import { stepVisitors, welcomeVisitors } from './visitors/visitors.ts';
import { stepWeather } from './weather.ts';

export { STEPS_PER_SECOND, STEP_SECONDS } from './calendar.ts';

function chargeRunningCosts(state: ParkState): void {
  for (const object of buildingsOf(state)) {
    if ('open' in object && !object.open) continue;
    const cost = runningCostOf(object);
    post(state, 'running', -cost);
    const stall = state.stalls[object.id];
    if (stall) stall.costs += cost;
  }
}

/** Settles the bills for the month that has just ended. */
function startMonth(state: ParkState): void {
  payWages(state);
  chargeInterest(state);
  state.refusedEntry = 0;
  state.fastPass = { ...state.fastPass, sold: 0 };
  for (const runtime of Object.values(state.attractions)) runtime.refused = 0;
  for (const runtime of Object.values(state.stalls)) {
    runtime.refused = 0;
    runtime.passed = 0;
  }
}

function startDay(state: ParkState): void {
  chargeRunningCosts(state);
  deliverStock(state);
  stepResearch(state, daysInMonth(state.step));
  wearRides(state);
}

/**
 * Applies the commands, then moves the whole park on by one fixed time step. Returns the reasons
 * for any commands that were refused.
 */
export function stepSimulation(state: ParkState, commands: readonly Command[] = []): string[] {
  const refusals = commands.flatMap((command) => applyCommand(state, command) ?? []);
  if (state.failed) return refusals;
  state.step++;
  if (monthNumber(state.step) !== monthNumber(state.step - 1)) startMonth(state);
  if (isNewDay(state.step)) startDay(state);
  stepWeather(state);
  welcomeVisitors(state);
  stepAttractions(state);
  stepStalls(state);
  stepFacilities(state);
  stepStaff(state);
  stepVisitors(state);
  stepFeelings(state);
  stepFireworks(state);
  stepDebt(state);
  stepChallenge(state);
  return refusals;
}
