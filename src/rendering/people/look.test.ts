import { describe, expect, it } from 'vitest';
import { ACT_IDS } from '../../simulation/staff/acts.ts';
import { LOOKS_KEPT, costumeOf, lookOf, looksKept } from './look.ts';

describe('what people look like', () => {
  it('is the same each time, even after it has been forgotten', () => {
    const first = lookOf(7);
    expect(lookOf(7)).toBe(first);
    // A long day of new Visitors.
    for (let id = 100; id < 100 + LOOKS_KEPT * 2; id++) lookOf(id);
    expect(looksKept()).toBe(LOOKS_KEPT);
    const again = lookOf(7);
    expect(again).not.toBe(first);
    expect(again).toEqual(first);
  });
});

describe('what staff wear', () => {
  it('is a different costume for everybody who can be hired', () => {
    const models = [
      costumeOf('mechanic', null).model,
      costumeOf('cleaner', null).model,
      ...ACT_IDS.map((act) => costumeOf('entertainer', act).model),
    ];
    expect(ACT_IDS).toHaveLength(20);
    expect(new Set(models).size).toBe(22);
  });
});
