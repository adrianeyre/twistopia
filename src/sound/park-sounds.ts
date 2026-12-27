import { middleOf, nameOf } from '../simulation/building/objects.ts';
import type { PlacedObject } from '../simulation/building/objects.ts';
import { trackOf } from '../simulation/building/objects.ts';
import { rideDefinition } from '../simulation/content/catalogue.ts';
import { INSIDE, RIDING, VISITOR, VISITOR_FIELDS } from '../simulation/snapshot.ts';
import type { AttractionSnapshot, Snapshot } from '../simulation/snapshot.ts';
import type { Vector } from '../simulation/vector.ts';
import { audible, hear, loudnessAt } from './hearing.ts';
import type { Ears, Voice } from './hearing.ts';

/** Everything in the park that makes a sound for as long as it goes on. */

/** Metres each second at which a Coaster is as loud as it gets. */
const FULL_SPEED = 24;
/** Slower than this and going up, a train is on its chain. */
const CHAIN_SPEED = 5;
/** Going down this fast makes riders scream. */
const SCREAM_SPEED = 13;
/** This many people close by make a full crowd. */
const FULL_CROWD = 45;

/** The place on a track, and whether it goes up or down there. */
function onTrack(object: PlacedObject & { kind: 'coaster' }, metres: number) {
  const { frames, distances } = trackOf(object);
  let [low, high] = [0, distances.length - 1];
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((distances[middle] as number) < metres) low = middle + 1;
    else high = middle;
  }
  const here = frames[low];
  const next = frames[Math.min(low + 1, frames.length - 1)];
  if (!here || !next) return undefined;
  const { x, y, z } = here.position;
  const run = Math.hypot(next.position.x - x, next.position.y - y, next.position.z - z);
  return { at: { x, y, z }, slope: run > 0 ? (next.position.y - y) / run : 0 };
}

function coasterVoices(
  ears: Ears,
  object: PlacedObject & { kind: 'coaster' },
  { id, train, riders }: AttractionSnapshot,
): Voice[] {
  if (!train) return [];
  const speed = Math.abs(train.speed);
  const place = speed > 0.3 ? onTrack(object, train.distance) : undefined;
  if (!place) return [];
  const { at, slope } = place;
  const share = Math.min(1, speed / FULL_SPEED);
  const isClimbing = slope > 0.12 && speed < CHAIN_SPEED;
  const voices = [
    hear(ears, at, {
      key: `roll-${id}`,
      sound: 'coaster-rolling',
      strength: 0.15 + share * 0.85,
      rate: 0.7 + share * 0.6,
    }),
  ];
  if (isClimbing) {
    voices.push(hear(ears, at, { key: `chain-${id}`, sound: 'coaster-chain', strength: 0.7 }));
  }
  if (riders.length > 0 && slope < -0.3 && speed > SCREAM_SPEED) {
    const strength = Math.min(1, 0.3 + riders.length / 20);
    voices.push(hear(ears, at, { key: `scream-${id}`, sound: 'screams', strength }));
  }
  return voices;
}

/** How big the crowd round the Player sounds, from 0 to 1. */
export function crowdAt({ position }: Ears, { visitors }: Pick<Snapshot, 'visitors'>): number {
  let near = 0;
  for (let at = 0; at < visitors.length; at += VISITOR_FIELDS) {
    const activity = visitors[at + VISITOR.activity];
    if (activity === INSIDE || activity === RIDING) continue;
    near += loudnessAt(
      Math.hypot(
        (visitors[at + VISITOR.x] as number) - position.x,
        (visitors[at + VISITOR.y] as number) - position.y,
        (visitors[at + VISITOR.z] as number) - position.z,
      ),
    );
  }
  return Math.min(1, near / FULL_CROWD) ** 0.7;
}

export interface Surroundings {
  /** From 0 to 1. */
  readonly rain: number;
  readonly overcast: number;
  readonly darkness: number;
  readonly indoors: number;
}

/** The sounds of one moment. A park that is paused is quiet, apart from the weather. */
export function soundsOf(
  ears: Ears,
  objects: readonly PlacedObject[],
  snapshot: Snapshot,
  { rain, overcast, darkness, indoors }: Surroundings,
): Voice[] {
  const all = (key: string, strength: number): Voice => ({
    key,
    sound: key,
    strength,
    side: 0,
    rate: 1,
  });
  const outside = 1 - indoors * 0.85;
  const voices = [
    all('rain', rain * 0.6 * outside),
    all('wind', (0.05 + overcast * 0.25) * outside),
    all('birds', Math.max(0, 1 - overcast * 1.6) * (1 - darkness) * 0.16 * outside),
  ];
  if (snapshot.speed !== 'paused') {
    voices.push(all('crowd', crowdAt(ears, snapshot) * 0.6 * outside));
    const live = new Map(snapshot.attractions.map((each) => [each.id, each]));
    const stalls = new Map(snapshot.stalls.map((each) => [each.id, each]));
    for (const object of objects) {
      if (object.kind === 'coaster') {
        const now = live.get(object.id);
        if (now) voices.push(...coasterVoices(ears, object, now));
      } else if (object.kind === 'ride') {
        const isRunning = live.get(object.id)?.phase === 'running';
        if (!isRunning) continue;
        const { engine } = rideDefinition(object.definition);
        const at = raised(middleOf(object));
        const sound = `engine-${engine}`;
        voices.push(hear(ears, at, { key: `ride-${object.id}`, sound, strength: 0.75 }));
      } else if (object.kind === 'stall' && object.open) {
        const { queued = 0 } = stalls.get(object.id) ?? {};
        if (queued === 0) continue;
        const at = raised(middleOf(object));
        voices.push(hear(ears, at, { key: `stall-${object.id}`, sound: 'stall', strength: 0.4 }));
      }
    }
  }
  return audible(voices);
}

const raised = ({ x, z, ...rest }: { x: number; z: number; y?: number }): Vector => ({
  x,
  y: (rest.y ?? 0) + 2,
  z,
});

export interface Happening {
  readonly sound: string;
  /** Written on the screen for Players who want subtitles. */
  readonly subtitle: string;
  readonly at: Vector | undefined;
}

/** Notices what has just happened between two moments in the same park. */
export function happenings(
  before: Snapshot,
  after: Snapshot,
  objects: readonly PlacedObject[],
): Happening[] {
  const found: Happening[] = [];
  const old = new Map(before.attractions.map(({ id, phase }) => [id, phase]));
  for (const { id, phase } of after.attractions) {
    if (phase !== 'broken' || old.get(id) === 'broken' || !old.has(id)) continue;
    const object = objects.find((each) => each.id === id);
    if (!object) continue;
    found.push({
      sound: 'breakdown',
      subtitle: `[A loud clunk: ${nameOf(object)} breaks down]`,
      at: raised(middleOf(object)),
    });
  }
  const isRaining = (now: Snapshot) => now.weather[0]?.kind === 'rainy';
  if (isRaining(after) && !isRaining(before)) {
    found.push({ sound: '', subtitle: '[It starts to rain]', at: undefined });
  }
  if (after.fireworks.showing && !before.fireworks.showing) {
    found.push({ sound: '', subtitle: '[Fireworks crackle over the park]', at: undefined });
  }
  if (after.challenge?.outcome === 'won' && before.challenge?.outcome === 'playing') {
    found.push({ sound: 'won', subtitle: '[A fanfare plays]', at: undefined });
  }
  const last = before.news.at(-1)?.number ?? 0;
  if (after.news.some(({ number, kind }) => number > last && kind === 'good')) {
    found.push({ sound: 'news', subtitle: '[A chime for good news]', at: undefined });
  }
  return found;
}
