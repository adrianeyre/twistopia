import type { Page } from '@playwright/test';
import { createServer } from 'vite';
import type { Command } from '../../src/simulation/commands.ts';
import type { SavedPark } from '../../src/storage/parks.ts';

/** Ready-made parks, built by the simulation itself and put straight into the browser's database. */

type Parks = typeof import('../../src/simulation/testing/parks.ts');
type PlaceAndRide = typeof import('../../src/simulation/testing/place-and-ride.ts');
type Save = typeof import('../../src/simulation/save.ts');

export interface PreparedSubject {
  readonly name: string;
  readonly isCoaster: boolean;
  /** Whether the Avatar walks round inside it, until the Player leaves. */
  readonly isWalkThrough: boolean;
  /** The tile to aim at when placing it. */
  readonly aim: { readonly x: number; readonly z: number };
  /** How many quarter turns to give it first, so that a long Coaster fits in the park. */
  readonly rotation: number;
  /** A park with paths waiting for it. */
  readonly park: SavedPark;
}

/** The definitions are found by Vite, so they have to be loaded through it here as well. */
async function withSimulation<T>(
  work: (load: <M>(path: string) => Promise<M>) => Promise<T>,
): Promise<T> {
  const server = await createServer({
    configFile: false,
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  });
  try {
    return await work((path) => server.ssrLoadModule(path) as Promise<never>);
  } finally {
    await server.close();
  }
}

const FOLDER = '/src/simulation';

export const busyPark = (): Promise<SavedPark> =>
  withSimulation(async (load) => {
    const parks = await load<Parks>(`${FOLDER}/testing/parks.ts`);
    const { serialise } = await load<Save>(`${FOLDER}/save.ts`);
    const state = parks.busyPark();
    parks.run(state, 60);
    return { id: 'busy', ...serialise(state) };
  });

/** The IDs of what stands in the funfair, for finding it there. */
export interface Funfair {
  readonly park: SavedPark;
  readonly ids: Readonly<Record<'gallery' | 'ducks' | 'dodgems' | 'battery', number>>;
}

/** A busy park with games to play and fireworks to watch, an hour before they begin. */
export const funfair = (): Promise<Funfair> =>
  withSimulation(async (load) => {
    const parks = await load<Parks>(`${FOLDER}/testing/parks.ts`);
    const { serialise } = await load<Save>(`${FOLDER}/save.ts`);
    const state = parks.busyPark();
    const stall = (definition: string, x: number) =>
      parks.build(state, { kind: 'stall', definition }, parks.at(x, 45));
    const [gallery, ducks] = [stall('shooting-gallery', 45), stall('hook-a-duck', 48)];
    const dodgems = parks.build(state, { kind: 'ride', definition: 'dodgems' }, parks.at(36, 34));
    parks.connect(state, dodgems);
    parks.send(state, { type: 'setOpen', id: dodgems, open: true });
    const battery = parks.build(
      state,
      { kind: 'scenery', definition: 'firework-battery' },
      parks.at(30, 30),
    );
    parks.run(state, 20);
    return {
      park: { id: 'funfair', ...serialise(state) },
      ids: { gallery, ducks, dodgems, battery },
    };
  });

/** Level track along column 12, close to the ground, with no way across. */
export const dividedPark = (): Promise<SavedPark> =>
  withSimulation(async (load) => {
    const { at, build, newPark, send } = await load<Parks>(`${FOLDER}/testing/parks.ts`);
    const { serialise } = await load<Save>(`${FOLDER}/save.ts`);
    const state = newPark();
    const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(12, 40));
    const piece = { kind: 'track', length: 60, turn: 0, slope: 0, bank: 0 } as const;
    send(state, { type: 'addPiece', id, piece });
    return { id: 'divided', ...serialise(state) };
  });

/** A Career park that fails half a minute from now, and an earlier save from before the trouble. */
export const failingCareer = (): Promise<{ park: SavedPark; checkpoint: SavedPark }> =>
  withSimulation(async (load) => {
    const parks = await load<Parks>(`${FOLDER}/testing/parks.ts`);
    const { serialise } = await load<Save>(`${FOLDER}/save.ts`);
    const { STEPS_PER_MONTH } = await load<typeof import('../../src/simulation/calendar.ts')>(
      `${FOLDER}/calendar.ts`,
    );
    const state = parks.newCareer(7);
    const checkpoint = { id: 'career#0', ...serialise(state) };
    state.money = -50_000;
    parks.run(state, 1);
    state.belowSince = (state.belowSince ?? 0) - STEPS_PER_MONTH * 3 + 30 * 60;
    return { park: { id: 'career', ...serialise(state) }, checkpoint };
  });

/** Rusty Sands, on the day before its goals are met. */
export const nearlyWonChallenge = (): Promise<SavedPark> =>
  withSimulation(async (load) => {
    const { PLAYERS } = await load<
      typeof import('../../src/simulation/testing/scenario-players.ts')
    >(`${FOLDER}/testing/scenario-players.ts`);
    const { serialise } = await load<Save>(`${FOLDER}/save.ts`);
    let saved: SavedPark | undefined;
    PLAYERS['rusty-sands']?.((state) => {
      if (!saved && state.step > 18_000 * 3.2) {
        saved = { id: 'challenge', ...serialise({ ...state, money: 900_000 }) };
      }
    });
    if (!saved) throw new Error('Rusty Sands ended too soon.');
    return saved;
  });

/** One park for every Ride and Blueprint, each with paths laid but the Ride itself missing. */
export const prepareSubjects = (): Promise<PreparedSubject[]> =>
  withSimulation(async (load) => {
    const parks = await load<Parks>(`${FOLDER}/testing/parks.ts`);
    const { subjects } = await load<PlaceAndRide>(`${FOLDER}/testing/place-and-ride.ts`);
    const { serialise } = await load<Save>(`${FOLDER}/save.ts`);
    const { rideDefinition } = await load<
      typeof import('../../src/simulation/content/catalogue.ts')
    >(`${FOLDER}/content/catalogue.ts`);
    const { motionFor } = await load<typeof import('../../src/simulation/rides/placed.ts')>(
      `${FOLDER}/rides/placed.ts`,
    );
    return subjects().map(({ name, item, spot }) => {
      const state = parks.newPark(7);
      const send = (command: Command) => parks.send(state, command);
      const tiles = parks.lineOf([32, 63], [32, 57], [12, 57]);
      send({ type: 'layPath', kind: 'path', level: 0, tiles });
      const id = parks.build(state, item, spot);
      parks.connect(state, id, 3);
      const object = parks.attractionOf(state, id);
      send({ type: 'delete', id });
      // The game aims with the middle of a Ride, but with the start of a Coaster's track.
      const size =
        item.kind === 'ride' ? rideDefinition(item.definition).size : { width: 1, depth: 1 };
      return {
        name,
        isCoaster: item.kind === 'blueprint',
        isWalkThrough: object.kind === 'ride' && Boolean(motionFor(object).inside),
        aim: {
          x: spot.x + Math.floor((size.width - 1) / 2),
          z: spot.z + Math.floor((size.depth - 1) / 2),
        },
        rotation: spot.rotation,
        park: { id: 'prepared', ...serialise(state) },
      };
    });
  });

/** Puts a park in the browser's database, and shows the title screen. */
export async function seedPark(
  page: Page,
  park: SavedPark,
  name = 'Test park',
  of?: string,
): Promise<void> {
  await page.goto('/');
  // Waits for the game to make its database.
  await page.getByRole('button', { name: 'New park' }).isEnabled();
  await page.evaluate(
    async ([saved, title, parent]) => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        // The game may still be making it, so make whatever is missing in the same way.
        const request = indexedDB.open('twistopia', 2);
        request.onupgradeneeded = () => {
          for (const store of ['parks', 'summaries', 'blueprints']) {
            if (request.result.objectStoreNames.contains(store)) continue;
            request.result.createObjectStore(store, { keyPath: 'id' });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(new Error('The database did not open'));
      });
      await new Promise<void>((resolve) => {
        const transaction = database.transaction(['parks', 'summaries'], 'readwrite');
        transaction.objectStore('parks').put(saved);
        transaction.objectStore('summaries').put({
          id: saved.id,
          name: title,
          date: '1 March, year 1',
          savedAt: Date.now(),
          version: 1,
          ...(parent && { of: parent }),
        });
        transaction.oncomplete = () => resolve();
      });
      database.close();
    },
    [park, name, of] as const,
  );
  await page.reload();
}
