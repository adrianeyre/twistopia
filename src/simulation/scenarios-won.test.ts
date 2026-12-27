import { describe, expect, it } from 'vitest';
import { PLAYERS } from './testing/scenario-players.ts';

describe('each scenario', () => {
  it.each(Object.keys(PLAYERS))('%s can be won', (id) => {
    const { state } = (PLAYERS[id] as NonNullable<(typeof PLAYERS)[string]>)();
    expect(state.challenge?.outcome).toBe('won');
  });
});
