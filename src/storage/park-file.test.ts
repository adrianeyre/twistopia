import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { SAVE_VERSION, checksum, serialise } from '../simulation/save.ts';
import type { SavedState } from '../simulation/save.ts';
import { startPark } from '../simulation/challenge.ts';
import type { ParkState } from '../simulation/state.ts';
import { run } from '../simulation/testing/parks.ts';
import { samplePark } from '../simulation/testing/sample.ts';
import {
  LARGEST_CONTENTS,
  LARGEST_FILE,
  asNewSave,
  fileNameFor,
  packPark,
  unpackPark,
} from './park-file.ts';
import { listParks, savePark } from './parks.ts';

const SAMPLES = Object.values(
  import.meta.glob<SavedState>('../simulation/testing/fixtures/save-version-*.json', {
    eager: true,
    import: 'default',
  }),
);
const park = samplePark();
const NOT_ALLOWED = /damaged, or something in it is not allowed/;

const pack = async (contents: BlobPart): Promise<Blob> =>
  new Response(new Blob([contents]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
/** A file with a correct checksum, so that only its contents can give it away. */
const fileOf = (state: unknown, more = {}): Promise<Blob> => {
  const text = JSON.stringify(state);
  return pack(
    JSON.stringify({
      format: 'twistopia-park',
      version: SAVE_VERSION,
      checksum: checksum(text),
      state: text,
      ...more,
    }),
  );
};
/** The sample park, after one change that no game would make. */
function changed(change: (state: ParkState & Record<string, unknown>) => void): Promise<Blob> {
  const copy = structuredClone(park) as ParkState & Record<string, unknown>;
  change(copy);
  return fileOf(copy);
}

describe('park files', () => {
  it('bring back a whole park with nothing lost, which carries on the same', async () => {
    const file = await packPark(serialise(park));
    expect(file.size).toBeLessThan(serialise(park).state.length / 3);
    const opened = await unpackPark(file);
    expect(opened).toEqual(JSON.parse(JSON.stringify(park)));
    const original = structuredClone(park);
    run(opened, 20);
    run(original, 20);
    expect(opened).toEqual(original);
  });

  it.each(SAMPLES.map((sample) => [sample.version, sample] as const))(
    'open when they come from version %i of the game',
    async (_, sample) => {
      const state = await unpackPark(await packPark(sample));
      expect(state.objects.length).toBeGreaterThan(3);
    },
  );

  it('hold a Challenge as well', async () => {
    const state = startPark({
      ...{ mode: 'challenge', scenario: 'rusty-sands' },
      ...{ name: 'Rescue', seed: 1, unlimitedMoney: false },
    });
    expect((await unpackPark(await packPark(serialise(state)))).challenge).toEqual(state.challenge);
  });

  it('get a file name from the park, whatever it is called', () => {
    expect(fileNameFor('  Sunny / Sands: 2! ')).toBe('sunny-sands-2.twistopia');
    expect(fileNameFor('../../..')).toBe('park.twistopia');
  });
});

describe('importing', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
  });

  it('always adds a new park, and never writes over one', async () => {
    const file = await packPark(serialise(park));
    for (let time = 0; time < 2; time++) {
      const { park: save, summary } = asNewSave(await unpackPark(file));
      await savePark(save, summary);
    }
    const parks = await listParks();
    expect(parks).toHaveLength(2);
    expect(new Set(parks.map(({ id }) => id)).size).toBe(2);
    expect(parks[0]).toMatchObject({ name: park.name, mode: 'sandbox' });
  });
});

describe('a bad park file', () => {
  it('is refused if it is something else altogether', async () => {
    const others: BlobPart[] = ['', 'hello', '{"a":1}', new Uint8Array([31, 139, 8, 0, 1, 2, 3])];
    for (const contents of others) {
      await expect(unpackPark(new Blob([contents]))).rejects.toThrow(/not a Twistopia park file/);
    }
    for (const contents of ['', 'null', '[]', '{"format":"other"}', '"twistopia-park"']) {
      await expect(unpackPark(await pack(contents))).rejects.toThrow(/not a Twistopia park file/);
    }
  });

  it('is refused if any of it is cut off or altered', async () => {
    const whole = await packPark(serialise(park));
    await expect(unpackPark(whole.slice(0, whole.size / 2))).rejects.toThrow(/not a Twistopia/);
    const saved = serialise(park);
    const altered = { ...saved, state: saved.state.replace('"money":', '"money":9') };
    await expect(packPark(altered)).rejects.toThrow(/damaged/);
    await expect(unpackPark(await fileOf(park, { checksum: 5 }))).rejects.toThrow(NOT_ALLOWED);
  });

  it('is refused if it is too big, packed or unpacked', async () => {
    const huge = { size: LARGEST_FILE + 1 } as Blob;
    await expect(unpackPark(huge)).rejects.toThrow(/too big/);
    // Zeros pack into almost nothing.
    const bomb = await pack(new Uint8Array(LARGEST_CONTENTS + 1024));
    expect(bomb.size).toBeLessThan(LARGEST_FILE / 10);
    await expect(unpackPark(bomb)).rejects.toThrow(/too big/);
  });

  it('says so clearly if it comes from a newer version', async () => {
    const newer = fileOf({ anything: true }, { version: SAVE_VERSION + 1 });
    await expect(unpackPark(await newer)).rejects.toThrow(/newer version of the game/);
  });

  it.each<[string, (state: ParkState & Record<string, unknown>) => void]>([
    ['something unknown', (state) => (state.extra = 1)],
    ['something unknown deep inside', (state) => Object.assign(state.visitors[0] ?? {}, { x2: 1 })],
    ['a missing part', (state) => Reflect.deleteProperty(state, 'visitors')],
    ['text for a number', (state) => Object.assign(state, { money: '5' })],
    ['part of a penny', (state) => (state.money = 0.5)],
    ['no weight at all', (state) => Object.assign(state, { step: -1 })],
    [
      'a Ride that does not exist',
      (state) => Object.assign(state.objects[0] ?? {}, { definition: 'x' }),
    ],
    [
      'a Ride named like part of the language',
      (state) => Object.assign(state.objects[0] ?? {}, { definition: 'constructor' }),
    ],
    ['a zone that does not exist', (state) => (state.zones = { 5: 'moon' })],
    [
      'a Stall that never was',
      (state) => (state.avatarItems = { hand: { product: 'x', bites: 1 } }),
    ],
    ['two of the same Visitor', (state) => state.visitors.push(...state.visitors.slice(0, 1))],
    [
      'too many Visitors',
      (state) => {
        const [one] = state.visitors;
        state.visitors = Array.from({ length: 2001 }, (_, id) => ({ ...one, id: id + 1 }) as never);
      },
    ],
    ['a Ride with no state', (state) => Reflect.deleteProperty(state.attractions, 1)],
    [
      'a tile outside the park',
      (state) => {
        state.objects = state.objects.map((object) => ({ ...object, x: 5000 }));
      },
    ],
    [
      'a queue at a Ride that is not there',
      (state) => (state.avatar = { status: 'riding', attraction: 99, seat: 500 }),
    ],
    [
      'a scenario outside Challenge mode',
      (state) => (state.challenge = { scenario: 'rusty-sands', outcome: 'playing', endedAt: null }),
    ],
    [
      'a Coaster with no station',
      (state) => {
        state.objects = state.objects.map((object) =>
          object.kind === 'coaster' ? { ...object, pieces: object.pieces.slice(1) } : object,
        );
      },
    ],
  ])('is refused if it holds %s', async (_, change) => {
    await expect(unpackPark(await changed(change))).rejects.toThrow(NOT_ALLOWED);
  });

  it('cannot change how other objects behave', async () => {
    const text = JSON.stringify(park).replace('{', '{"__proto__":{"hacked":true},');
    const file = await pack(
      JSON.stringify({
        ...{ format: 'twistopia-park', version: SAVE_VERSION },
        ...{ checksum: checksum(text), state: text },
      }),
    );
    await expect(unpackPark(file)).rejects.toThrow(NOT_ALLOWED);
    expect(({} as { hacked?: boolean }).hacked).toBeUndefined();
  });

  it('cannot hide anything in a name', async () => {
    const file = changed((state) => (state.name = '<b>Hi</b>\u202Egnp\u0000'.padEnd(80, 'x')));
    const { name } = await unpackPark(await file);
    // It stays as plain text, which React never treats as HTML.
    expect(name).toBe('<b>Hi</b>gnp'.padEnd(40, 'x'));
  });
});
