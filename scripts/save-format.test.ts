import { describe, expect, it } from 'vitest';
import { findSaveProblems, recordProblem } from './save-format.ts';
import type { SaveFacts, SaveRecord } from './save-format.ts';

const recorded: SaveRecord = {
  version: 2,
  ids: { rides: ['gallopers'], stalls: ['tea'] },
  format: { money: 'number' },
};
const now: SaveFacts = { ...recorded, oldest: 1, migrations: 1, samples: [1, 2] };

describe('the save format check', () => {
  it('passes when nothing has changed', () => {
    expect(findSaveProblems(recorded, now)).toEqual([]);
  });

  it('fails if the format changes without a new version', () => {
    const changed = { ...now, format: { money: 'string' } };
    expect(findSaveProblems(recorded, changed)[0]).toMatch(/SAVE_VERSION is still 2/);
    expect(recordProblem(recorded, changed)).toMatch(/raise SAVE_VERSION above 2/);
  });

  it('asks for a step, a sample and a record for a new version', () => {
    const next = { ...now, version: 3, format: { money: 'string' } };
    expect(findSaveProblems(recorded, next)).toEqual([
      expect.stringMatching(/Version 3 is not recorded/),
      expect.stringMatching(/needs 2/),
      expect.stringMatching(/no sample file for version 3/),
    ]);
    expect(recordProblem(recorded, next)).toBeUndefined();
  });

  it('never lets an ID go, and notices new ones', () => {
    const ids = { rides: ['sea-horses'], stalls: ['tea'] };
    expect(findSaveProblems(recorded, { ...now, ids })).toEqual([
      expect.stringMatching(/"gallopers" has gone/),
      expect.stringMatching(/sea-horses is new/),
    ]);
  });

  it('never goes back to an older version', () => {
    expect(recordProblem(recorded, { ...now, version: 1 })).toMatch(/never go down/);
  });
});
