import { describe, expect, it } from 'vitest';
import { distance, length } from '../vector.ts';
import { carriedAt, closestGap, layCircuit, sharpness, timetable } from './circuit.ts';

/** A lap with a hill, starting on a straight. */
const loop = layCircuit([
  { x: 0, y: 1, z: 0, radius: 0 },
  { x: 12, y: 1, z: 0, radius: 3 },
  { x: 12, y: 4, z: -14, radius: 3 },
  { x: -8, y: 1, z: -14, radius: 4 },
  { x: -8, y: 1, z: 0, radius: 2 },
]);
const places = Array.from({ length: 400 }, (_, index) => (index / 400) * loop.length);

describe('a circuit', () => {
  it('is one smooth line that joins up with itself', () => {
    const step = 0.01;
    for (const place of places) {
      const [a, b] = [loop.at(place), loop.at(place + step)];
      expect(distance(a.position, b.position)).toBeCloseTo(step, 3);
      expect(length(a.forward)).toBeCloseTo(1, 6);
      expect(distance(a.forward, b.forward)).toBeLessThan(0.01);
    }
    expect(distance(loop.at(0).position, loop.at(loop.length).position)).toBeLessThan(1e-6);
    expect(loop.at(-2)).toEqual(loop.at(loop.length - 2));
  });

  it('never bends more sharply than it was told to', () => {
    for (const place of places) expect(sharpness(loop, place)).toBeLessThan(1 / 2 + 0.02);
  });

  it('makes a bend tighter where there is no room, and says so', () => {
    const tight = layCircuit([
      { x: 0, y: 0, z: 0, radius: 0 },
      { x: 3, y: 0, z: 0, radius: 5 },
      { x: 3, y: 0, z: -3, radius: 5 },
      { x: -3, y: 0, z: -3, radius: 5 },
      { x: -3, y: 0, z: 0, radius: 5 },
    ]);
    expect(tight.bends[1]?.radius).toBeLessThan(5);
  });

  it('carries both ends of a long car on the line', () => {
    for (const place of places) {
      const { at, z } = carriedAt(loop, place, 2);
      const front = { x: at.x - z.x, y: at.y - z.y, z: at.z - z.z };
      expect(distance(front, loop.at(place + 1).position)).toBeLessThan(0.12);
    }
  });
});

describe('a timetable', () => {
  const pace = {
    speed: (place: number) => (place > 20 && place < 30 ? 1 : 4),
    change: () => 1,
    ends: 0,
  };

  it('fills the time that it is given exactly, starting and ending at rest', () => {
    const table = timetable(loop.length, pace, 40);
    expect(table.duration).toBeCloseTo(40, 9);
    expect(table.at(0)).toBe(0);
    expect(table.at(40)).toBeCloseTo(loop.length, 6);
    expect(table.speed(0)).toBeCloseTo(0, 6);
    expect(table.speed(40)).toBeCloseTo(0, 3);
  });

  it('never goes backwards, and speeds up and slows down gently', () => {
    const table = timetable(loop.length, pace);
    for (let time = 0; time < table.duration; time += 0.05) {
      expect(table.at(time + 0.05)).toBeGreaterThanOrEqual(table.at(time));
      expect(Math.abs(table.speed(time + 0.05) - table.speed(time))).toBeLessThan(0.056);
    }
  });

  it('knows when something passes a place', () => {
    const table = timetable(loop.length, pace, 40);
    for (const place of [1, 12, 25, 50]) expect(table.at(table.when(place))).toBeCloseTo(place, 1);
  });

  it('finds the closest that two cars ever come', () => {
    const steady = timetable(60, { speed: () => 2, change: () => 1000, ends: 2 });
    expect(closestGap(60, steady, { interval: 10, lap: 30 })).toBeCloseTo(20, 1);
    // One that waits is caught up by the one behind it.
    const waits = timetable(60, { speed: () => 2, change: () => 1000, ends: 2 });
    expect(closestGap(60, waits, { interval: 10, lap: 35 })).toBeCloseTo(10, 1);
  });
});
