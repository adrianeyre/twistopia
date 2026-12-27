import { applyCommand } from '../commands.ts';
import type { Rotation } from '../grid.ts';
import type { ParkState } from '../state.ts';
import { at, build, connect, lineOf, newPark, passTest, run, send } from './parks.ts';

/**
 * The park that performance is measured in (issue #95). It is always built in the same way and
 * from one seed, so that two measurements can be compared. There is something on every street, and
 * enough Rides to bring as many Visitors as a park may hold.
 */

type Entry = readonly [definition: string, x: number, z: number, rotation: Rotation];

const COASTERS: readonly Entry[] = [
  ['timber-fang', 15, 27, 1],
  ['caterpillar-capers', 26, 13, 1],
];
/** Gentle Rides, thrills, shows and Rides on water, as a real park would mix them. */
const RIDES: readonly Entry[] = [
  ['gallopers', 3, 4, 0],
  ['pirate-galleon', 8, 4, 0],
  ['helter-skelter', 15, 4, 0],
  ['waltzer', 23, 4, 0],
  ['dodgems', 43, 4, 0],
  ['teacups', 29, 4, 0],
  ['chair-o-planes', 34, 4, 0],
  ['ghost-manor', 52, 4, 0],
  ['plunge-tower', 7, 10, 0],
  ['fun-house', 53, 11, 0],
  ['octopus', 10, 14, 0],
  ['frisbee-frenzy', 37, 14, 0],
  ['sea-horses', 44, 14, 0],
  ['candy-works', 24, 19, 2],
  ['top-scan', 3, 35, 0],
  ['wave-swinger', 54, 19, 0],
  ['cinema-4d', 42, 21, 1],
  ['loop-swing', 52, 27, 1],
  ['log-flume', 11, 35, 0],
  ['go-karts', 33, 35, 0],
  ['balloon-wheel', 5, 20, 0],
  ['tower-swings', 3, 28, 0],
  ['catapult', 8, 28, 0],
  ['biplanes', 13, 28, 0],
  ['dino-valley', 23, 35, 0],
  ['mirror-maze', 18, 29, 1],
  ['frog-hopper', 19, 4, 0],
  ['jungle-parade', 45, 35, 0],
  ['bumblebees', 39, 4, 0],
];
const STALLS: readonly Entry[] = [
  ['ice-cream-stall', 6, 59, 2],
  ['burger-stall', 10, 59, 2],
  ['drinks-stall', 14, 59, 2],
  ['chip-stall', 18, 59, 2],
  ['doughnut-stall', 22, 59, 2],
  ['souvenir-stall', 26, 59, 2],
  ['balloon-stall', 38, 59, 2],
  ['hat-stall', 42, 59, 2],
  ['drinks-stall', 46, 59, 2],
  ['burger-stall', 50, 59, 2],
  ['drinks-stall', 54, 59, 2],
  ['ice-cream-stall', 58, 59, 2],
  ['burger-stall', 6, 47, 2],
  ['drinks-stall', 12, 47, 2],
  ['slush-stall', 18, 47, 2],
  ['drinks-stall', 24, 47, 2],
  ['burger-stall', 38, 47, 2],
  ['drinks-stall', 44, 47, 2],
  ['ice-cream-stall', 50, 47, 2],
];
const FACILITIES: readonly Entry[] = [
  ...[8, 24, 40, 56].flatMap((x): Entry[] => [
    ['toilets', x, 57, 0],
    ['bench', x + 2, 57, 0],
    ['bin', x + 3, 57, 0],
    ['bench', x + 4, 57, 0],
  ]),
  ...[9, 21, 41, 53].flatMap((x): Entry[] => [
    ['toilets', x, 47, 2],
    ['bin', x + 1, 47, 2],
  ]),
  ['park-map', 31, 57, 0],
  ['first-aid', 34, 57, 0],
];

/** Builds the park, opens everything, and waits until it holds this many Visitors. */
export function benchmarkPark(visitors: number, longestSeconds = 1_500): ParkState {
  const state = newPark(2_000);
  const lay = (...corners: [number, number][]) =>
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf(...corners) });
  lay([32, 63], [32, 34]);
  for (const z of [58, 46, 34, 3]) lay([2, z], [61, z]);
  for (const x of [2, 61]) lay([x, 58], [x, 3]);

  const place = (kind: 'blueprint' | 'ride', [definition, x, z, rotation]: Entry) =>
    build(state, { kind, definition }, at(x, z, rotation));
  const open = (id: number) => send(state, { type: 'setOpen', id, open: true });
  for (const entry of COASTERS) {
    const id = place('blueprint', entry);
    connect(state, id, 3);
    passTest(state, id);
    open(id);
  }
  for (const entry of RIDES) {
    const id = place('ride', entry);
    connect(state, id, 3);
    open(id);
  }
  // The ways into the Rides have taken some of these places already.
  for (const [definition, x, z, rotation] of STALLS) {
    applyCommand(state, {
      type: 'place',
      item: { kind: 'stall', definition },
      spot: at(x, z, rotation),
    });
  }
  for (const [definition, x, z, rotation] of FACILITIES) {
    applyCommand(state, {
      type: 'place',
      item: { kind: 'facility', definition },
      spot: at(x, z, rotation),
    });
  }
  for (const role of ['mechanic', 'cleaner', 'entertainer'] as const) {
    for (let count = 0; count < 6; count++) send(state, { type: 'hire', role });
  }
  send(state, { type: 'setParkOpen', open: true });
  for (let seconds = 0; seconds < longestSeconds; seconds += 2) {
    if (state.visitors.length >= visitors) break;
    run(state, 2);
  }
  return state;
}
