import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stationModelOf } from '../building/objects.ts';
import { applyCommand } from '../commands.ts';
import { findObject } from '../state.ts';
import { at, build, newPark, send } from '../testing/parks.ts';
import { trustPark } from '../untrusted.ts';
import { designOf } from './design.ts';
import { START_BUILDINGS, startBuildingsFor, suitsStyle } from './stations.ts';
import { COASTER_STYLES, styleOf } from './styles.ts';
import type { CoasterStyleName } from './styles.ts';

const styles = Object.keys(COASTER_STYLES) as CoasterStyleName[];
const coasterOf = (state: ReturnType<typeof newPark>, id: number) => {
  const coaster = findObject(state, id);
  if (coaster?.kind !== 'coaster') throw new Error('There is no Coaster.');
  return coaster;
};

describe('the start buildings', () => {
  it.each(styles)('has several for a %s Coaster, and its usual one is among them', (style) => {
    const { theme } = styleOf(style);
    const list = startBuildingsFor({ style, theme });
    expect(list.length).toBeGreaterThanOrEqual(6);
    expect(list.filter(({ id }) => id === theme)).toHaveLength(1);
    expect(list.every(({ id }) => suitsStyle(id, style))).toBe(true);
  });

  it('all have a model and a name of their own', () => {
    const models = new Set(readdirSync('public/models'));
    for (const { id } of START_BUILDINGS) {
      expect(models).toContain(`${stationModelOf({ theme: id })}.glb`);
    }
    expect(new Set(START_BUILDINGS.map(({ name }) => name)).size).toBe(START_BUILDINGS.length);
  });

  it('change only how a Coaster looks, and can be undone', () => {
    const state = newPark();
    const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(20, 20));
    const before = coasterOf(state, id);
    send(state, { type: 'setStation', id, station: 'cannon-run' });
    const after = coasterOf(state, id);
    expect(after).toEqual({ ...before, station: 'cannon-run' });
    expect(stationModelOf(after)).toBe('cannon-run-station');
    expect(trustPark(structuredClone(state))).toBeDefined();
    send(state, { type: 'undo' });
    expect(coasterOf(state, id)).toEqual(before);
    send(state, { type: 'redo' });
    // Its usual building is the same as no choice at all.
    send(state, { type: 'setStation', id, station: 'timber-fang' });
    expect(coasterOf(state, id)).toEqual(before);
  });

  it('go with a saved Blueprint', () => {
    const state = newPark();
    const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(20, 20));
    send(state, { type: 'setStation', id, station: 'pulse' });
    const design = designOf(coasterOf(state, id));
    expect(design.station).toBe('pulse');
    send(state, { type: 'delete', id });
    const copy = build(state, { kind: 'saved-blueprint', design }, at(20, 20));
    expect(coasterOf(state, copy).station).toBe('pulse');
  });

  it('are refused where the train would not fit, or where there is no such building', () => {
    const state = newPark();
    const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(20, 20));
    for (const station of ['night-talon', 'nowhere']) {
      expect(applyCommand(state, { type: 'setStation', id, station })).toContain('does not suit');
    }
    const broken = structuredClone(state);
    broken.objects = broken.objects.map((object) => ({ ...object, station: 'night-talon' }));
    expect(trustPark(broken)).toBeUndefined();
  });
});
