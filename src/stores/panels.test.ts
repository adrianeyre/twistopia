import { beforeEach, describe, expect, it } from 'vitest';
import { readPanels, usePanels } from './panels.ts';

describe('the panels', () => {
  beforeEach(() => usePanels.getState().reset());

  it('can be moved, hidden and put back', () => {
    const { move, setHidden, reset } = usePanels.getState();
    move('clock', { x: 0.25, y: 1.4 });
    setHidden('manage', true);
    setHidden('manage', true);
    expect(usePanels.getState()).toMatchObject({
      hidden: ['manage'],
      places: { clock: { x: 0.25, y: 1 } },
    });
    move('clock', undefined);
    setHidden('manage', false);
    expect(usePanels.getState()).toMatchObject({ hidden: [], places: {} });
    move('build', { x: 0, y: 0 });
    reset();
    expect(usePanels.getState().places).toEqual({});
  });

  it('ignore anything unexpected in storage', () => {
    for (const stored of [undefined, null, 7, 'x', [], { hidden: 'all', places: [] }]) {
      expect(readPanels(stored)).toEqual({ hidden: [], places: {} });
    }
    expect(
      readPanels({
        hidden: ['clock', 'nothing', 4],
        places: { park: { x: -3, y: 0.5 }, clock: { x: null, y: 1 }, nothing: { x: 1, y: 1 } },
      }),
    ).toEqual({ hidden: ['clock'], places: { park: { x: 0, y: 0.5 } } });
  });
});
