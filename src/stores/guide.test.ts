import { beforeEach, describe, expect, it } from 'vitest';
import { takeLayout, takeSnapshot } from '../simulation/snapshot.ts';
import type { ParkState } from '../simulation/state.ts';
import { at, build, busyPark, lineOf, newPark, send } from '../simulation/testing/parks.ts';
import type { ViewMode } from './game.ts';
import { GUIDE_STEPS, useGuide } from './guide.ts';

const look = (state: ParkState, view: ViewMode = 'build') =>
  useGuide.getState().look({ layout: takeLayout(state), live: takeSnapshot(state, []), view });
const now = () => GUIDE_STEPS[useGuide.getState().at ?? -1];

describe('the guide', () => {
  beforeEach(() => useGuide.setState({ at: undefined, before: undefined, isKnown: false }));

  it('moves on when each thing is done, and not before', () => {
    const state = newPark();
    const path = (kind: 'path' | 'queue', ...corners: [number, number][]) =>
      send(state, { type: 'layPath', kind, level: 0, tiles: lineOf(...corners) });
    useGuide.getState().begin();
    look(state);
    expect(now()).toBe('path');
    path('path', [32, 58], [32, 50]);
    look(state);
    expect(now()).toBe('ride');
    const ride = build(state, { kind: 'ride', definition: 'gallopers' }, at(26, 50, 1));
    look(state);
    expect(now()).toBe('join');
    path('queue', [31, 53]);
    look(state);
    expect(now()).toBe('join');
    path('path', [31, 51]);
    look(state);
    expect(now()).toBe('open-ride');
    send(state, { type: 'setOpen', id: ride, open: true });
    look(state);
    expect(now()).toBe('open-park');
    send(state, { type: 'setParkOpen', open: true });
    look(state);
    expect(now()).toBe('stall');
    build(state, { kind: 'stall', definition: 'ice-cream-stall' }, at(31, 58, 1));
    look(state);
    expect(now()).toBe('explore');
    look(state, 'explore');
    expect(now()).toBe('queue');
    state.avatar = { status: 'queueing', attraction: ride, seat: 'front' };
    look(state, 'explore');
    expect(now()).toBe('enjoy');
    state.avatar = { status: 'riding', attraction: ride, seat: 0 };
    look(state, 'explore');
    expect(useGuide.getState().at).toBe(GUIDE_STEPS.length);
    expect(useGuide.getState().isKnown).toBe(true);
  });

  it('does not count what was there already, in a park that is full', () => {
    useGuide.getState().begin();
    look(busyPark());
    expect(now()).toBe('path');
  });

  it('can be skipped, and begun again', () => {
    useGuide.getState().begin();
    look(newPark());
    useGuide.getState().stop();
    expect(useGuide.getState()).toMatchObject({ at: undefined, isKnown: true });
    useGuide.getState().begin();
    look(newPark());
    expect(now()).toBe('path');
  });
});
