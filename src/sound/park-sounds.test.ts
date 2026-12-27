import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { RIDES } from '../simulation/content/catalogue.ts';
import { takeSnapshot } from '../simulation/snapshot.ts';
import type { Snapshot } from '../simulation/snapshot.ts';
import { busyPark, run } from '../simulation/testing/parks.ts';
import { FURTHEST, MOST_VOICES, audible, hear, loudnessAt } from './hearing.ts';
import type { Ears } from './hearing.ts';
import { happenings, soundsOf } from './park-sounds.ts';

const files = readdirSync('public/sounds').map((file) => file.replace(/\.wav$/, ''));
const earsAt = (x: number, z: number): Ears => ({
  position: { x, y: 2, z },
  right: { x: 1, y: 0, z: 0 },
});
const FINE = { rain: 0, overcast: 0, darkness: 0, indoors: 0 };

describe('distance', () => {
  it('makes everything quieter, down to nothing', () => {
    const steps = [0, 5, 20, 60, 120, FURTHEST].map(loudnessAt);
    expect(steps[0]).toBe(1);
    expect(steps.at(-1)).toBe(0);
    expect([...steps].sort((a, b) => b - a)).toEqual(steps);
  });

  it('puts a sound on the side that it comes from', () => {
    const voice = { key: 'a', sound: 'crowd', strength: 1 };
    expect(hear(earsAt(0, 0), { x: 30, y: 2, z: 0 }, voice).side).toBeGreaterThan(0.5);
    expect(hear(earsAt(0, 0), { x: -30, y: 2, z: 0 }, voice).side).toBeLessThan(-0.5);
    expect(hear(earsAt(0, 0), { x: 0, y: 2, z: 30 }, voice).side).toBe(0);
  });

  it('leaves out what nobody would hear, and keeps the loudest', () => {
    const voices = Array.from({ length: 40 }, (_, index) => ({
      ...{ key: `${index}`, sound: 'crowd', side: 0, rate: 1 },
      strength: index / 40,
    }));
    const kept = audible(voices);
    expect(kept).toHaveLength(MOST_VOICES);
    expect(kept[0]?.key).toBe('39');
  });
});

describe('the sounds of a park', () => {
  const state = busyPark();
  run(state, 90);
  const snapshot = takeSnapshot(state, []);
  const ride = state.objects.find(
    ({ id }) => snapshot.attractions.find((each) => each.id === id)?.phase === 'running',
  );

  it('has a file for every Ride engine and everything else that it plays', () => {
    for (const { engine } of RIDES) expect(files).toContain(`engine-${engine}`);
    const played = readFileSync('src/sound/park-sounds.ts', 'utf8').matchAll(
      /(?:sound: |all\()'([a-z-]+)'/g,
    );
    for (const [, sound] of played) expect(files).toContain(sound);
  });

  it('has a Ride that is louder close by', () => {
    expect(ride).toBeDefined();
    if (!ride) return;
    const [x, z] = [(ride.x - 31.5) * 3, (ride.z - 31.5) * 3];
    const strength = (ears: Ears) =>
      soundsOf(ears, state.objects, snapshot, FINE).find(({ key }) => key === `ride-${ride.id}`)
        ?.strength ?? 0;
    expect(strength(earsAt(x, z))).toBeGreaterThan(strength(earsAt(x + 45, z)) + 0.1);
    expect(strength(earsAt(x + 45, z))).toBeGreaterThan(0);
  });

  it('goes quiet when it is paused, but the weather carries on', () => {
    const wet = { ...FINE, rain: 1, overcast: 1 };
    const paused: Snapshot = { ...snapshot, speed: 'paused' };
    const keys = soundsOf(earsAt(0, 40), state.objects, paused, wet).map(({ key }) => key);
    expect(keys.sort()).toEqual(['rain', 'wind']);
  });

  it('is much quieter indoors when it rains', () => {
    const rain = (indoors: number) =>
      soundsOf(earsAt(0, 0), [], snapshot, { ...FINE, rain: 1, indoors }).find(
        ({ key }) => key === 'rain',
      )?.strength ?? 0;
    expect(rain(1)).toBeLessThan(rain(0) / 4);
  });

  it('says in words when a Ride breaks down, once', () => {
    if (!ride) return;
    const broken: Snapshot = {
      ...snapshot,
      attractions: snapshot.attractions.map((each) =>
        each.id === ride.id ? { ...each, phase: 'broken' } : each,
      ),
    };
    const found = happenings(snapshot, broken, state.objects);
    expect(found.map(({ sound }) => sound)).toEqual(['breakdown']);
    expect(found[0]?.subtitle).toMatch(/breaks down/);
    expect(happenings(broken, broken, state.objects)).toEqual([]);
  });
});
