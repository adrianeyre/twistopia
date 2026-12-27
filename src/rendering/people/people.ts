import { Color, Euler, Group, Matrix4, Quaternion, Vector3 } from 'three';
import { ModelBatch } from '../models/batch.ts';
import type { Tint } from '../models/batch.ts';
import { requestModel } from '../models/library.ts';
import type { Model } from '../models/library.ts';
import { quality } from '../quality.ts';
import { chooseLevel, sizeOnScreen, stepLevel } from '../models/levels.ts';
import type { LevelFade } from '../models/levels.ts';
import { PLACES } from '../../simulation/content/schema.ts';
import type { Place } from '../../simulation/content/schema.ts';
import type { SeatPose } from '../../simulation/rides/engine.ts';
import type { ActId } from '../../simulation/staff/acts.ts';
import type { Role } from '../../simulation/staff/staff.ts';
import { lookOf, staffLook } from './look.ts';
import type { Look } from './look.ts';
import { createSkeleton, pose } from './skeleton.ts';
import type { Joint, Stance } from './skeleton.ts';

/** People are small, so they keep their detail at smaller sizes than Rides do. */
const LIMITS = [0.3, 0.075] as const;
const HALF_HEIGHT = 0.9;

export interface Person {
  /** A Visitor's number, or 0 for the Avatar. */
  readonly id: number;
  readonly position: { readonly x: number; readonly y: number; readonly z: number };
  /** Used for people on their feet. Radians. */
  readonly heading: number;
  /** Used for people on a Ride, whose seats tilt. */
  readonly basis?: { readonly forward: Point; readonly up: Point } | undefined;
  readonly stance: Stance;
  /** Metres walked so far. */
  readonly walked: number;
  /** The models that they carry, by place. */
  readonly items?: Items | undefined;
  /** How far food is on its way to the mouth, from 0 to 1, for somebody who chooses when to eat. */
  readonly bite?: number | undefined;
  /** How much of the food is left, from 0 to 1. */
  readonly left?: number | undefined;
  /** Staff wear the clothes of their job, and always have its tools with them. */
  readonly role?: Role | undefined;
  /** The part that an entertainer plays. */
  readonly act?: ActId | null | undefined;
  readonly thrill?: number;
  /** From 0 for just standing up to 1 for seated. */
  readonly seated?: number | undefined;
}
export type Items = Readonly<Partial<Record<Place, string | undefined>>>;
type Point = { readonly x: number; readonly y: number; readonly z: number };

/**
 * How somebody on a Ride is turned. People on their feet stand upright, except on a Ride that tips
 * them over where they stand.
 */
export const basisOf = ({ stance, forward, up }: SeatPose): Person['basis'] =>
  stance === 'walk' || (stance === 'stand' && up.y > 0.9999) ? undefined : { forward, up };

export interface Eye {
  readonly position: Vector3;
  readonly fieldOfView: number;
  /** Returns false for things that are out of sight. */
  canSee(x: number, y: number, z: number, radius: number): boolean;
}

interface Memory {
  walked: number;
  moving: number;
  fade: LevelFade | undefined;
  seen: number;
}

/** Parts of a costume that come in pairs, and are made once for both sides. */
const SIDES = new Set(['upper-arm', 'forearm', 'thigh', 'shin', 'foot']);

const skeleton = createSkeleton();
const [base, matrix, size] = [new Matrix4(), new Matrix4(), new Matrix4()];
const [place, x, y, z, scale] = Array.from({ length: 5 }, () => new Vector3()) as [
  Vector3,
  Vector3,
  Vector3,
  Vector3,
  Vector3,
];
const turn = new Quaternion();
const UP = new Vector3(0, 1, 0);
const lean = new Euler();
/** Balloons are easy to see over a crowd, so they are drawn from further away than other things. */
const SMALLEST = { hand: 0.03, arm: 0.03, head: 0.015, balloon: 0.006 } as const;

/** Draws everybody: Visitors, riders and the Avatar. All of them share one set of batches. */
export class People {
  readonly group = new Group();
  #batch: ModelBatch | undefined;
  readonly #carried = new Map<string, ModelBatch>();
  readonly #memories = new Map<number, Memory>();
  #seconds = 0;
  #isStill = false;
  #frame = 0;
  /** How many people the last frame drew. */
  drawn = 0;
  /** False while anything that somebody wears or carries is still on its way. */
  isComplete = false;

  /** `isStill` is for a Player who asked for less motion. */
  begin(frameSeconds: number, isStill = false): void {
    this.#isStill = isStill;
    this.#seconds += frameSeconds;
    this.#frame++;
    this.drawn = 0;
    this.isComplete = true;
    this.#batch ??= this.#load('person');
    this.#batch?.begin();
    for (const batch of this.#carried.values()) batch.begin();
  }

  add(person: Person, frameSeconds: number, eye: Eye, fullDetail = false): void {
    const batch = this.#batch;
    if (!batch) return;
    const { id, position, role } = person;
    const memory = this.#remember(person, frameSeconds);
    if (
      !eye.canSee(position.x, position.y + HALF_HEIGHT, position.z, person.items?.balloon ? 3 : 1.4)
    )
      return;
    this.drawn++;

    const look = role ? staffLook(id, role, person.act) : lookOf(id);
    const { costume } = look;
    const items: Items = costume ? { hand: costume.tool } : (person.items ?? {});
    const distance = eye.position.distanceTo(place.set(position.x, position.y + 0.9, position.z));
    const { detail, limbs } = quality.plan;
    const onScreen = sizeOnScreen(HALF_HEIGHT * look.size, distance, eye.fieldOfView);
    memory.fade = stepLevel(
      memory.fade,
      (current) =>
        fullDetail ? 0 : chooseLevel(onScreen * detail, current, batch.model.levels.length, LIMITS),
      frameSeconds,
    );

    this.#stand(person, look);
    pose(skeleton, {
      stance: person.stance,
      walked: person.walked / look.size,
      moving: memory.moving,
      seconds: this.#seconds,
      offset: (id * 0.618) % 1,
      carrying: costume ? costume.hold : items.hand ? 'high' : undefined,
      holdsLeft: Boolean(items.arm ?? items.balloon),
      // Nobody eats a wand.
      bite: costume ? 0 : person.bite,
      thrill: person.thrill ?? 0,
      seated: person.seated ?? 1,
    });
    const { level, before, progress } = memory.fade;
    const isWhole = fullDetail || onScreen > limbs;
    if (before === undefined) this.#dress(batch, level, look, person, 1, isWhole);
    else {
      this.#dress(batch, level, look, person, progress, isWhole);
      this.#dress(batch, before, look, person, -progress, isWhole);
    }
    if (costume) this.#wear(costume.model, level, look);
    for (const spot of PLACES) {
      const model = items[spot];
      if (!model || onScreen <= (role ? 0.01 : SMALLEST[spot])) continue;
      this.#carry(model, spot, person, look, onScreen > LIMITS[0] ? 0 : onScreen > 0.1 ? 1 : 2);
    }
  }

  end(): void {
    this.#batch?.end();
    for (const batch of this.#carried.values()) batch.end();
    if (this.#frame % 600 !== 0) return;
    for (const [id, { seen }] of this.#memories) {
      if (seen < this.#frame - 600) this.#memories.delete(id);
    }
  }

  #remember({ id: number, role, walked, stance }: Person, frameSeconds: number): Memory {
    // Staff and Visitors are numbered apart.
    const id = role ? -number : number;
    let memory = this.#memories.get(id);
    if (!memory) {
      memory = { walked, moving: 0, fade: undefined, seen: 0 };
      this.#memories.set(id, memory);
    }
    const isWalking = stance === 'walk' && Math.abs(walked - memory.walked) > 1e-4;
    // Ease in and out of a walk, as a real step does.
    const target = isWalking ? 1 : 0;
    memory.moving += (target - memory.moving) * Math.min(1, frameSeconds * 9);
    memory.walked = walked;
    memory.seen = this.#frame;
    return memory;
  }

  #stand({ position, heading, basis }: Person, look: Look): void {
    if (basis) {
      z.copy(basis.forward).negate();
      y.copy(basis.up);
      x.crossVectors(y, z);
      base.makeBasis(x, y, z).setPosition(position.x, position.y, position.z);
    } else {
      base.compose(place.copy(position), turn.setFromAxisAngle(UP, heading), scale.setScalar(1));
    }
    base.multiply(size.makeScale(look.size * look.build, look.size, look.size * look.build));
  }

  #dress(
    batch: ModelBatch,
    level: number,
    look: Look,
    { stance, items }: Person,
    fade: number,
    /** False for somebody so far away that small parts would be less than a pixel. */
    isWhole: boolean,
  ): void {
    const put = (part: string, joint: Joint, tint: Tint) =>
      batch.place(level, part, matrix.multiplyMatrices(base, skeleton[joint]), fade, tint);
    const tints = tintsOf(look);
    put('hips', 'hips', tints.bottoms);
    put('chest', 'chest', tints.top);
    if (look.backpack && stance !== 'sit' && stance !== 'slide' && stance !== 'fly')
      put('backpack', 'chest', tints.extra);
    for (const side of ['left', 'right'] as const) {
      put('upper-arm', `${side}-upper-arm`, tints.top);
      if (isWhole) put('forearm', `${side}-forearm`, tints.hands);
      if (isWhole && look.longSleeves) {
        put('long-sleeve', `${side}-upper-arm`, tints.top);
        put('long-cuff', `${side}-forearm`, tints.top);
      }
      const bare = look.legs === 'trousers' ? '' : 'bare-';
      put(`${bare}thigh`, `${side}-thigh`, tints.bottoms);
      put(`${bare}shin`, `${side}-shin`, tints.bottoms);
      if (isWhole) put('foot', `${side}-foot`, tints.shoes);
    }
    const upright = stance === 'stand' || stance === 'walk';
    if (look.legs === 'skirt' && upright) put('skirt', 'hips', tints.bottoms);
    if (look.wears === 'tabard') put('tabard', 'chest', tints.extra);
    if (stance === 'slide') batch.place(level, 'mat', base, fade, tints.mat);

    const hides = look.costume?.hides;
    if (hides === 'face') return;
    matrix.multiplyMatrices(base, skeleton.head);
    if (look.headSize !== 1)
      matrix.multiply(size.makeScale(look.headSize, look.headSize, look.headSize));
    batch.place(level, 'head', matrix, fade, tints.top);
    if (hides === 'hair') return;
    const hasHat = items?.head !== undefined;
    // Big curls would come through a hat.
    const isFlat = hasHat && look.hairStyle === 'hair-curly';
    batch.place(level, isFlat ? 'hair-short' : look.hairStyle, matrix, fade, tints.hair);
    if (look.wears === 'hard-hat') batch.place(level, 'hard-hat', matrix, fade, tints.extra);
    if (look.cap && !hasHat) batch.place(level, 'cap', matrix, fade, tints.extra);
    if (isWhole && look.glasses) batch.place(level, 'glasses', matrix, fade, tints.extra);
  }

  /** Puts a costume on over the body. Each of its parts goes on the joint that it is named after. */
  #wear(name: string, level: number, { headSize }: Look): void {
    const batch = this.#batchOf(name);
    if (!batch) return;
    const { parts } = batch.model.levels[level] as Model['levels'][number];
    for (const part of parts.keys()) {
      const joints = SIDES.has(part)
        ? ([`left-${part}`, `right-${part}`] as Joint[])
        : [part === 'prop' ? 'hand' : (part as Joint)];
      for (const joint of joints) {
        matrix.multiplyMatrices(base, skeleton[joint]);
        if (joint === 'head') matrix.multiply(size.makeScale(...cube(headSize)));
        batch.place(level, part, matrix);
      }
    }
  }

  #batchOf(name: string): ModelBatch | undefined {
    let batch = this.#carried.get(name);
    if (!batch) {
      batch = this.#load(name);
      if (!batch) return undefined;
      batch.begin();
      this.#carried.set(name, batch);
    }
    return batch;
  }

  /** Draws one thing where it is carried. */
  #carry(name: string, spot: Place, { id, left }: Person, look: Look, level: number): void {
    const batch = this.#batchOf(name);
    if (!batch) return;
    const joint = spot === 'head' ? 'head' : spot === 'hand' ? 'hand' : 'left-hand';
    matrix.multiplyMatrices(base, skeleton[joint]);
    if (spot === 'head') matrix.multiply(size.makeScale(...cube(look.headSize)));
    else if (spot === 'balloon') {
      // It leans one way and then the other, as if the air were moving.
      const time = this.#isStill ? id : this.#seconds + id * 2.1;
      lean.set(Math.sin(time * 0.7) * 0.07, id, Math.sin(time * 0.53 + 1) * 0.09);
      matrix.multiply(size.makeRotationFromEuler(lean));
      // Everybody has a string of the same length, however tall they are.
      matrix.multiply(size.makeScale(...cube(1 / look.size)));
    } else if (left !== undefined) matrix.multiply(size.makeScale(...cube(0.5 + left * 0.5)));
    // Some things come in several kinds, and each person always has the same one.
    const { parts } = batch.model.levels[0] as Model['levels'][number];
    const kinds = [...parts.keys()].filter((part) => part.startsWith('item'));
    batch.place(level, kinds[id % kinds.length] ?? 'item', matrix);
  }

  #load(name: string): ModelBatch | undefined {
    const state = requestModel(name);
    if (state.status !== 'ready') {
      this.isComplete = false;
      return undefined;
    }
    const batch = new ModelBatch(state.model);
    this.group.add(batch);
    return batch;
  }

  dispose(): void {
    this.#batch?.dispose();
    for (const batch of this.#carried.values()) batch.dispose();
  }
}

const cube = (side: number): [number, number, number] => [side, side, side];

type Tints = Record<'top' | 'hands' | 'bottoms' | 'shoes' | 'hair' | 'extra' | 'mat', Tint>;
const tintsByLook = new WeakMap<Look, Tints>();
function tintsOf(look: Look): Tints {
  let tints = tintsByLook.get(look);
  if (!tints) {
    const { skin, top, bottoms, shoes, hair, extra, costume } = look;
    const with_ = (cloth: Look['top']): Tint => ({ skin, cloth });
    tints = {
      top: with_(top),
      // Gloves cover the whole hand.
      hands: costume?.hands ? { skin: new Color(costume.hands), cloth: top } : with_(top),
      bottoms: with_(bottoms),
      shoes: with_(shoes),
      hair: with_(hair),
      extra: with_(extra),
      mat: with_(skin.clone().set('#ffffff')),
    };
    tintsByLook.set(look, tints);
  }
  return tints;
}
