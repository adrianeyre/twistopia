import { describe, expect, it } from 'vitest';
import { FADE_SECONDS, LEVEL_SIZES, chooseLevel, sizeOnScreen, stepLevel } from './levels.ts';

describe('detail levels', () => {
  it('follow the size on the screen, not the distance alone', () => {
    const [near, far] = [sizeOnScreen(5, 10, 60), sizeOnScreen(5, 200, 60)];
    expect(chooseLevel(near, undefined, 3)).toBe(0);
    expect(chooseLevel(far, undefined, 3)).toBe(2);
    // Zooming in makes the same object bigger from the same place.
    expect(sizeOnScreen(5, 200, 20)).toBeGreaterThan(far * 2);
  });

  it('do not flicker at a limit', () => {
    const [limit] = LEVEL_SIZES;
    expect(chooseLevel(limit * 0.99, 0, 3)).toBe(1);
    expect(chooseLevel(limit * 1.01, 1, 3)).toBe(1);
    expect(chooseLevel(limit * 1.3, 1, 3)).toBe(0);
  });

  it('never ask for a level that a model does not have', () => {
    expect(chooseLevel(0, undefined, 1)).toBe(0);
  });

  it('fade from one to the next, but start with no fade', () => {
    const fade = stepLevel(undefined, () => 1, 0.01);
    expect(fade).toEqual({ level: 1, before: undefined, progress: 1 });
    stepLevel(fade, () => 0, 0.01);
    expect(fade).toMatchObject({ level: 0, before: 1, progress: 0 });
    stepLevel(fade, () => 2, FADE_SECONDS / 2);
    expect(fade).toMatchObject({ level: 0, before: 1 });
    stepLevel(fade, () => 0, FADE_SECONDS);
    expect(fade).toEqual({ level: 0, before: undefined, progress: 1 });
  });
});
