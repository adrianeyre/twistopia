import { describe, expect, it } from 'vitest';
import { PLAYERS } from './testing/scenario-players.ts';

// Each one plays for months or years, which can take a slow computer more than a minute.
describe('each scenario', { timeout: 180_000 }, () => {
  it.each(Object.keys(PLAYERS))('%s can be won', (id) => {
    const { state } = (PLAYERS[id] as NonNullable<(typeof PLAYERS)[string]>)();
    expect(state.challenge?.outcome).toBe('won');
  });
});
