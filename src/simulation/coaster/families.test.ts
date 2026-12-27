import { describe, expect, it } from 'vitest';
import { createObject, stationTile, trackOf } from '../building/objects.ts';
import type { PlacedCoaster } from '../building/objects.ts';
import { Ground, digsOf, volumesAt } from '../building/ground.ts';
import { HOME_PLOTS } from '../building/plots.ts';
import { withPiece } from '../commands.ts';
import { BLUEPRINTS } from '../content/catalogue.ts';
import type { Blueprint } from '../content/schema.ts';
import { tileAt, tileKey } from '../grid.ts';
import { trainSeatPose } from '../rides/seats.ts';
import { at } from '../testing/parks.ts';
import { dot } from '../vector.ts';
import { rideDemand } from '../weather.ts';
import { TUNNEL, tunnelOf } from './scenes.ts';
import { shedOf, wallsOf } from './shed.ts';
import { spinAt } from './spin.ts';
import { seatsPerTrain, spaceOf, styleOf } from './styles.ts';
import { supportsOf } from './supports.ts';
import { frameAt } from './track.ts';
import { circuitOf } from './validation.ts';

/** What makes each of the later families of Coaster different from the first five. */

const ofStyle = (style: Blueprint['style']) =>
  BLUEPRINTS.filter((each) => each.style === style).map((each) => {
    const coaster = createObject(
      1,
      { kind: 'blueprint', definition: each.id },
      at(32, 32),
    ) as PlacedCoaster;
    const track = circuitOf(coaster);
    if (!track) throw new Error(`${each.name} has no finished circuit`);
    return { name: each.name, coaster, track };
  });

/** Every few metres of a circuit. */
const along = (length: number, step = 3) =>
  Array.from({ length: Math.floor(length / step) }, (_, index) => index * step);

describe.each([...ofStyle('inverted'), ...ofStyle('flying')])('$name', ({ coaster, track }) => {
  it('carries its riders under the rails, clear of the ground', () => {
    const lowest = spaceOf(coaster.style).below;
    // Some of them dive into trenches, so the ground is not always flat.
    const digs = digsOf({}, [coaster], {});
    for (const distance of along(track.length)) {
      const { position, up } = frameAt(track, distance);
      const seat = trainSeatPose(coaster, track, distance, 0).position;
      const above = { x: seat.x - position.x, y: seat.y - position.y, z: seat.z - position.z };
      expect(dot(above, up)).toBeLessThan(-0.8);
      const room = position.y - (digs.get(tileKey(tileAt(position.x, position.z)))?.floor ?? 0);
      if (up.y > 0.95) expect(room).toBeGreaterThan(lowest - 0.3);
    }
  });

  it('is held from above, by columns that no train touches', () => {
    const ground = new Ground({}, [coaster], {});
    const bents = supportsOf(coaster, [coaster], {}, ground).filter(({ legs }) => legs.length > 0);
    expect(bents.length).toBeGreaterThan(10);
    for (const { top, legs } of bents) {
      const [column] = legs;
      const aside = Math.hypot((column?.top.x ?? 0) - top.x, (column?.top.z ?? 0) - top.z);
      expect(aside).toBeGreaterThan(2.5);
    }
  });
});

it('keeps the room that a hanging train needs free under its track', () => {
  const [{ coaster } = { coaster: undefined }] = ofStyle('inverted');
  const frame = coaster && trackOf(coaster).frames[0];
  if (!frame) throw new Error('There is no inverted Coaster');
  const [volume] = volumesAt(frame, spaceOf('inverted'));
  expect(volume?.bottom).toBeCloseTo(frame.position.y - 2.3);
  expect(volume?.top).toBeCloseTo(frame.position.y + 0.9);
});

it('moves a tunnel down round a hanging train, and leaves the others where they were', () => {
  for (const style of ['inverted', 'flying'] as const) {
    const [room, space] = [tunnelOf(style), spaceOf(style)];
    expect(room.above).toBeGreaterThan(space.above);
    expect(room.below).toBeGreaterThanOrEqual(space.below);
    expect(room.above + room.below).toBeCloseTo(TUNNEL.above + TUNNEL.below);
  }
  expect(tunnelOf('steel')).toBe(TUNNEL);
});

it.each(ofStyle('flying'))('$name: riders lie face down, head first', ({ coaster, track }) => {
  for (const distance of along(track.length, 20)) {
    const car = frameAt(track, distance);
    const pose = trainSeatPose(coaster, track, distance, 0);
    expect(pose.stance).toBe('fly');
    expect(dot(pose.up, car.forward)).toBeCloseTo(1);
    expect(dot(pose.forward, car.up)).toBeCloseTo(-1);
    // A view that must not roll looks level, the way that the train goes.
    expect(pose.calm?.y).toBeCloseTo(0);
  }
});

describe.each(ofStyle('spinning'))('$name', ({ coaster, track }) => {
  const style = styleOf(coaster.style);

  it('spins its cars smoothly, and brings them back to the station facing forwards', () => {
    const stop = track.station.stopAt;
    for (let car = 0; car < style.train.cars; car++) {
      expect(spinAt(style, track, stop - car * style.train.carSpacing, car)).toBeCloseTo(0);
    }
    let before = 0;
    let most = 0;
    for (const distance of along(track.length - 1, 0.25)) {
      const turned = spinAt(style, track, distance, 0);
      // Less than half a turn for every metre is quick, and never a jump.
      expect(Math.abs(turned - before)).toBeLessThan(0.8);
      before = turned;
      most = Math.max(most, Math.abs(turned));
    }
    expect(most).toBeGreaterThan(Math.PI * 3);
    const last = spinAt(style, track, track.length - 1, 0) / (Math.PI * 2);
    expect(last).toBeCloseTo(Math.round(last), 6);
  });

  it('turns neighbouring cars in opposite ways, with nobody leaving their seat', () => {
    const distance = track.length / 2;
    expect(Math.sign(spinAt(style, track, distance, 0))).toBe(
      -Math.sign(spinAt(style, track, distance, 1)),
    );
    for (let seat = 0; seat < seatsPerTrain(style); seat++) {
      const { position, rest } = trainSeatPose(coaster, track, distance, seat);
      const car = Math.floor(seat / style.seats.length);
      const middle = frameAt(track, distance - car * style.train.carSpacing).position;
      const reach = (from: typeof position) =>
        Math.hypot(from.x - middle.x, from.y - middle.y, from.z - middle.z);
      // Less motion shows the same seat as if the car did not spin.
      expect(reach(rest?.position ?? middle)).toBeCloseTo(reach(position), 5);
    }
  });
});

describe.each(ofStyle('indoor'))('$name', ({ coaster, track }) => {
  const shed = shedOf(coaster);

  it('has a building over all of its track, and none over its station', () => {
    const outside = track.frames.filter(({ position: { x, y, z } }) => {
      const isUnder = shed?.tiles.has(tileKey(tileAt(x, z))) === true;
      if (isUnder) expect(y + spaceOf(coaster.style).above).toBeLessThan(shed.top);
      return !isUnder;
    });
    // The station, and a few metres at each end of it.
    expect((outside.length * track.length) / track.frames.length).toBeLessThan(34);
    for (let ahead = 0; ahead < 6; ahead++) {
      for (const right of [0, 1, 2]) {
        expect(shed?.tiles.has(tileKey(stationTile(coaster, right, ahead)))).toBe(false);
      }
    }
  });

  it('lets the train in and out through gaps in its walls', () => {
    expect(wallsOf(coaster).filter(({ rails }) => rails !== undefined)).toHaveLength(2);
  });

  it('is a good place to be in the rain', () => {
    expect(rideDemand(coaster, 'rainy')).toBeGreaterThan(1);
  });
});

it.each(['water', 'spinning'] as const)('never turns the riders of a %s Coaster over', (style) => {
  const [first] = ofStyle(style);
  if (!first) throw new Error(`There is no ${style} Coaster`);
  const started = { ...first.coaster, pieces: first.coaster.pieces.slice(0, 1) };
  const loop = { kind: 'loop', length: 80, turn: 45, slope: 0, bank: 0 } as const;
  expect(withPiece(started, loop, {}, HOME_PLOTS)).toContain('has no pieces like that');
});

it.each(ofStyle('water'))('$name comes down into deep water', ({ coaster }) => {
  expect(coaster.pieces.some(({ kind }) => kind === 'brakes')).toBe(true);
});
