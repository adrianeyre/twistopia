import type { ParkState } from '../state.ts';
import { at, build, busyPark, connect, lineOf, passTest, run, send } from './parks.ts';

/**
 * A park with something of everything under way: Rides, a Coaster, Stalls, staff, a zone, Visitors,
 * and the Avatar in a queue. `pnpm run saves:record` keeps one for each version of the save format.
 */
export function samplePark(): ParkState {
  const state = busyPark(7);
  const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
  passTest(state, id);
  connect(state, id);
  send(state, { type: 'setOpen', id, open: true });
  for (const role of ['mechanic', 'cleaner', 'entertainer'] as const) {
    send(state, { type: 'hire', role });
  }
  send(state, { type: 'setZone', theme: 'pirate', tiles: lineOf([10, 50], [14, 50]) });
  run(state, 90);
  send(state, { type: 'joinQueue', id: 1, seat: 'front' });
  run(state, 20);
  return state;
}
