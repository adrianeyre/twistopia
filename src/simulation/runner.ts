import { SPEEDS, STEP_SECONDS } from './calendar.ts';
import { applyCommand } from './commands.ts';
import type { Command } from './commands.ts';
import type { ParkState } from './state.ts';
import { stepSimulation } from './step.ts';

/** After a long pause, such as a sleeping laptop, the park carries on instead of catching up. */
const LONGEST_CATCH_UP_SECONDS = 0.25;

/**
 * Turns uneven real time into whole, fixed time steps. The caller supplies the time that has
 * passed, so this class never reads a clock and gives the same result for the same input.
 */
export class SimulationRunner {
  readonly state: ParkState;
  #unusedSeconds = 0;

  constructor(state: ParkState) {
    this.state = state;
  }

  /**
   * Applies a command between two steps, so that building works while the park is paused.
   * Returns the reason if it is refused.
   */
  send(command: Command): string | undefined {
    return applyCommand(this.state, command);
  }

  /** Returns the number of steps taken. A higher speed takes more steps, never longer ones. */
  advance(elapsedSeconds: number): number {
    const real = Math.min(Math.max(elapsedSeconds, 0), LONGEST_CATCH_UP_SECONDS);
    this.#unusedSeconds += real * SPEEDS[this.state.speed];
    // The tiny allowance stops rounding errors from holding a step back.
    const steps = Math.floor(this.#unusedSeconds / STEP_SECONDS + 1e-9);
    this.#unusedSeconds = Math.max(0, this.#unusedSeconds - steps * STEP_SECONDS);
    for (let step = 0; step < steps; step++) stepSimulation(this.state);
    return steps;
  }
}
