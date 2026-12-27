import { describe, expect, it } from 'vitest';
import { CLIMB, FLASHING, FireworkPlan, LASTS, brightnessAt } from './firework-plan.ts';

/** The guideline for photosensitive epilepsy: no more than three flashes in any second. */
const SAFE = 3;

/** The moments at which fireworks open during a display, with frames of some length. */
function openings(frame: (index: number) => number, isGentle: boolean, batteries = 3): number[] {
  const plan = new FireworkPlan();
  const seen = new Set<number>();
  const opened: number[] = [];
  let now = 0;
  for (let index = 0; now < 120; index++) {
    const seconds = frame(index);
    now += seconds;
    for (const { age, number } of plan.advance(seconds, batteries, isGentle)) {
      if (age <= 0 || seen.has(number)) continue;
      seen.add(number);
      opened.push(now);
    }
  }
  return opened;
}
const mostInASecond = (moments: readonly number[]) =>
  Math.max(
    ...moments.map((from) => moments.filter((each) => each >= from && each < from + 1).length),
  );

describe('the plan for a display', () => {
  const frames: readonly [string, (index: number) => number][] = [
    ['a smooth screen', () => 1 / 60],
    ['a fast screen', () => 1 / 144],
    ['a slow computer', () => 1 / 12],
    ['a computer that stops and starts', (index) => (index % 40 === 0 ? 0.9 : 1 / 60)],
  ];
  it.each(frames)('stays well inside the limit for flashes on %s', (_, frame) => {
    for (const isGentle of [false, true]) {
      const moments = openings(frame, isGentle);
      expect(moments.length).toBeGreaterThan(20);
      expect(mostInASecond(moments)).toBeLessThan(SAFE);
    }
  });

  it('is no faster with more batteries', () => {
    const [one, many] = [1, 12].map((count) => openings(() => 1 / 60, false, count));
    expect(many).toEqual(one);
  });

  it('is much slower for a Player who asked for less motion', () => {
    const [full, gentle] = [false, true].map((isGentle) => openings(() => 1 / 60, isGentle));
    expect(gentle?.length).toBeLessThan((full?.length ?? 0) / 2);
  });

  it('stands still while the park is paused, and ends by itself', () => {
    const plan = new FireworkPlan();
    for (let frame = 0; frame < 200; frame++) plan.advance(1 / 60, 1, false);
    const before = plan.advance(0, 1, false);
    expect(before.length).toBeGreaterThan(1);
    expect(plan.advance(0, 1, false)).toEqual(before);
    for (let frame = 0; frame < 60 * (CLIMB + LASTS) + 2; frame++) plan.advance(1 / 60, 0, false);
    expect(plan.advance(1 / 60, 0, false)).toEqual([]);
  });
});

describe('how bright one firework is', () => {
  it.each([false, true])('goes up once and down once, slowly (gentle: %s)', (isGentle) => {
    const curve = Array.from({ length: 301 }, (_, index) =>
      brightnessAt({ age: (index / 300) * LASTS, isGentle }),
    );
    const peak = curve.indexOf(Math.max(...curve));
    expect(curve.slice(0, peak + 1)).toEqual([...curve.slice(0, peak + 1)].sort((a, b) => a - b));
    expect(curve.slice(peak)).toEqual([...curve.slice(peak)].sort((a, b) => b - a));
    expect((peak / 300) * LASTS).toBeCloseTo(isGentle ? FLASHING.opensGently : FLASHING.opens, 1);
    expect(brightnessAt({ age: -0.1, isGentle })).toBe(0);
    expect(curve.at(-1)).toBe(0);
  });
});
