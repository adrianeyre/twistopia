import { describe, expect, it } from 'vitest';
import {
  AIM_GAMES,
  FIELD,
  beginAim,
  hasWon,
  isOver,
  isStanding,
  passTime,
  placeOf,
  tryAt,
} from './aiming.ts';
import type { AimGame, AimGameName } from './aiming.ts';

const NAMES = Object.keys(AIM_GAMES) as AimGameName[];

/** Tries for a target that can be seen, the way that somebody who never misses would. */
function catchOne(game: AimGame): AimGame {
  const target = game.targets.find((each) => {
    const { x } = placeOf(game, each.id);
    return isStanding(game, each) && x > 0 && x < FIELD.width;
  });
  if (!target) throw new Error('There is nothing to catch');
  const { x, y } = placeOf(game, target.id);
  return tryAt(game, x, y);
}

describe.each(NAMES)('%s', (name) => {
  it('scores what is caught, and nothing for a miss', () => {
    const start = passTime(beginAim(name, 7, false), 1);
    const caught = catchOne(start);
    expect(caught.score).toBeGreaterThan(0);
    expect(caught.last?.points).toBe(caught.score);
    const missed = tryAt(caught, 0, FIELD.height);
    expect(missed.score).toBe(caught.score);
    expect(missed.left).toBe(AIM_GAMES[name].count - 2);
  });

  it('ends when the tries run out, or the time does', () => {
    let game = beginAim(name, 1, false);
    for (let tries = 0; tries < AIM_GAMES[name].count; tries++) game = tryAt(game, 0, 60);
    expect(isOver(game)).toBe(true);
    expect(hasWon(game)).toBe(false);
    expect(tryAt(game, 50, 30)).toBe(game);
    const late = passTime(beginAim(name, 1, false), AIM_GAMES[name].seconds);
    expect(isOver(late)).toBe(true);
  });

  it('has no clock in a gentle game, slower targets, and a prize for any catch', () => {
    const [usual, gentle] = [beginAim(name, 3, false), beginAim(name, 3, true)];
    expect(isOver(passTime(gentle, 1000))).toBe(false);
    const moved = (game: AimGame) => {
      const [from, to] = [placeOf(game, 1), placeOf(passTime(game, 0.2), 1)];
      return Math.hypot(to.x - from.x, to.y - from.y);
    };
    expect(moved(gentle)).toBeLessThan(moved(usual) * 0.75);
    expect(hasWon(catchOne(gentle))).toBe(true);
  });

  it('can be won by somebody who aims well', () => {
    let game = beginAim(name, 5, false);
    while (!isOver(game)) game = catchOne(passTime(game, 2));
    expect(hasWon(game)).toBe(true);
  });
});

describe('the targets', () => {
  it('hide their points under the ducks, in another order each time', () => {
    const order = (seed: number) =>
      beginAim('hook-a-duck', seed, false)
        .targets.map(({ points }) => points)
        .join();
    expect(order(1)).toBe(order(1));
    expect(new Set([1, 2, 3, 4, 5].map(order)).size).toBeGreaterThan(2);
  });

  it('stand up again in the Shooting Gallery, but a duck that is caught stays caught', () => {
    for (const name of NAMES) {
      const caught = catchOne(beginAim(name, 1, true));
      const target = caught.targets.find(({ hitAt }) => hitAt !== undefined);
      if (!target) throw new Error('Nothing was caught');
      expect(isStanding(caught, target)).toBe(false);
      expect(isStanding(passTime(caught, 9), target)).toBe(AIM_GAMES[name].returns);
    }
  });
});
