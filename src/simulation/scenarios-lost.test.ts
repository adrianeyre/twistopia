import { describe, expect, it } from 'vitest';
import { STEPS_PER_MONTH } from './calendar.ts';
import { createChallenge } from './challenge.ts';
import { SCENARIOS } from './content/catalogue.ts';
import { runUntil } from './testing/parks.ts';

const MONTH = STEPS_PER_MONTH / 60;

describe('each scenario', () => {
  it.each(SCENARIOS.map(({ id }) => id))('%s is lost by somebody who does nothing', (id) => {
    const state = createChallenge({ scenario: id, name: 'Test' });
    runUntil(state, () => state.failed, MONTH * 61);
    expect(state.challenge?.outcome).toBe('lost');
  });
});
