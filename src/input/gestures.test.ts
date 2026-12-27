import { describe, expect, it } from 'vitest';
import { Gestures } from './gestures.ts';

describe('fingers on the park', () => {
  it('slides with one finger', () => {
    const gestures = new Gestures();
    gestures.press(1, 100, 100);
    expect(gestures.move(1, 130, 90)).toEqual({
      fingers: 1,
      right: 30,
      down: -10,
      spread: 1,
      twist: 0,
    });
    expect(gestures.lift(1)).toBe(0);
    expect(gestures.move(1, 0, 0)).toBeUndefined();
  });

  it('pinches and slides with two', () => {
    const gestures = new Gestures();
    gestures.press(1, 100, 100);
    gestures.press(2, 200, 100);
    const apart = gestures.move(2, 300, 100);
    expect(apart?.spread).toBeCloseTo(2);
    expect(apart?.right).toBe(50);
    expect(apart?.twist).toBeCloseTo(0);
    expect(gestures.move(2, 200, 100)?.spread).toBeCloseTo(0.5);
  });

  it('twists the short way round', () => {
    const gestures = new Gestures();
    gestures.press(1, 100, 100);
    gestures.press(2, 0, 101);
    const turn = gestures.move(2, 0, 99);
    expect(Math.abs(turn?.twist ?? 9)).toBeLessThan(0.05);
  });

  it('ignores a third finger', () => {
    const gestures = new Gestures();
    for (const id of [1, 2, 3]) gestures.press(id, id * 50, 0);
    expect(gestures.count).toBe(2);
    expect(gestures.move(3, 0, 0)).toBeUndefined();
  });

  it('does not leap when two fingers are almost together', () => {
    const gestures = new Gestures();
    gestures.press(1, 100, 100);
    gestures.press(2, 101, 100);
    expect(gestures.move(2, 110, 100)?.spread).toBe(1);
  });
});
