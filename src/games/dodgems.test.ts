import { describe, expect, it } from 'vitest';
import type { DrivenCar } from '../simulation/rides/engine.ts';
import { BumpScore, DODGEMS } from './dodgems.ts';

const BUMPER = { half: 0.4, radius: 0.5 };
const car = (z: number, heading = 0, speed = 2): DrivenCar => ({
  x: 0,
  z,
  heading,
  speed,
  pushX: 0,
  pushZ: 0,
  progress: 0,
  steer: 0,
  mood: 0,
});

describe('the Dodgems', () => {
  it('score once for each bump with the front', () => {
    const score = new BumpScore();
    // Heading 0 faces -Z, so the other car is ahead.
    expect(score.watch(0, [car(0), car(-4, 0, 0)], BUMPER, false)).toBeUndefined();
    expect(score.watch(0, [car(0), car(-1.85, 0, 0)], BUMPER, false)).toBe('hit');
    expect(score.watch(0, [car(0), car(-1.85, 0, 0)], BUMPER, false)).toBeUndefined();
    expect(score.score).toBe(DODGEMS.hit);
    score.watch(0, [car(0), car(-4, 0, 0)], BUMPER, false);
    score.watch(0, [car(0), car(-1.85, 0, 0)], BUMPER, false);
    expect(score.hits).toBe(2);
  });

  it('take points for being struck from behind, but not in a gentle game or below zero', () => {
    const struck = [car(0, 0, 0), car(1.85)];
    const score = new BumpScore();
    score.score = 20;
    expect(score.watch(0, struck, BUMPER, false)).toBe('struck');
    expect(score.score).toBe(20 - DODGEMS.struck);
    const gentle = new BumpScore();
    gentle.score = 20;
    gentle.watch(0, struck, BUMPER, true);
    expect(gentle.score).toBe(20);
    const empty = new BumpScore();
    empty.watch(0, struck, BUMPER, false);
    expect(empty.score).toBe(0);
  });

  it('ignore cars that rest against each other', () => {
    const score = new BumpScore();
    expect(score.watch(0, [car(0, 0, 0), car(-1.85, 0, 0)], BUMPER, false)).toBeUndefined();
    expect(score.score).toBe(0);
  });
});
