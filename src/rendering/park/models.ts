import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import {
  STATION_HEIGHT,
  definitionOf,
  groundTiles,
  hasStation,
  coasterThemeOf,
  stationModelOf,
  trackOf,
} from '../../simulation/building/objects.ts';
import type { PlacedCoaster, PlacedObject } from '../../simulation/building/objects.ts';
import { isFence } from '../../simulation/building/edges.ts';
import { facing } from '../../simulation/building/ground.ts';
import type { Ground } from '../../simulation/building/ground.ts';
import { landHeight } from '../../simulation/building/land.ts';
import { pathHeight } from '../../simulation/building/paths.ts';
import type { Paths } from '../../simulation/building/paths.ts';
import { STATION_LENGTH } from '../../simulation/coaster/pieces.ts';
import { scenesOf } from '../../simulation/coaster/scenes.ts';
import { styleOf } from '../../simulation/coaster/styles.ts';
import { frameAt } from '../../simulation/coaster/track.ts';
import type { TrackFrame } from '../../simulation/coaster/track.ts';
import { spinAt } from '../../simulation/coaster/spin.ts';
import { carDistance } from '../../simulation/coaster/train.ts';
import { circuitOf } from '../../simulation/coaster/validation.ts';
import {
  DIRECTIONS,
  GATE,
  LEVEL_HEIGHT,
  PARK_EDGE,
  TILE,
  rotationAngle,
  spotMiddle,
  tileMiddle,
  tileOf,
  turnedSize,
} from '../../simulation/grid.ts';
import type { Size, Tile } from '../../simulation/grid.ts';
import type { PartPose } from '../../simulation/rides/engine.ts';
import { motionFor } from '../../simulation/rides/placed.ts';
import { wayOf } from '../../simulation/rides/way.ts';
import type { MotionView } from '../../worker/playback.ts';
import { panelsIn, placePanels } from '../mirrors.ts';
import type { Panel } from '../mirrors.ts';
import { ModelBatch } from '../models/batch.ts';
import { crownPlace } from '../track/shed-view.ts';
import { requestModel } from '../models/library.ts';
import { tripsOn } from '../../session/riding.ts';
import { quality } from '../quality.ts';
import { chooseLevel, sizeOnScreen, stepLevel } from '../models/levels.ts';
import type { LevelFade } from '../models/levels.ts';
import { partMatrix } from '../models/parts.ts';
import type { Eye } from '../people/people.ts';
import type { Ornament } from './dressing.ts';
import { INSIDE_PART } from './interiors.ts';

const UP = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);
const STILL = new Matrix4();
const [place, right, up, back, centre] = Array.from({ length: 5 }, () => new Vector3()) as [
  Vector3,
  Vector3,
  Vector3,
  Vector3,
  Vector3,
];
const [root, part, carMatrix] = [new Matrix4(), new Matrix4(), new Matrix4()];
const turn = new Quaternion();
const MOST_STAND_INS = 64;
/** How far one car of a train reaches from its middle, in metres. */
const CAR_SIZE = 3.6;
const COASTER_COLOUR = '#8a5a35';

/** Puts a model on the track, with its -Z axis pointing along the direction of travel. */
export function trackMatrix(
  { position, right: across, up: above, forward }: TrackFrame,
  out: Matrix4,
): Matrix4 {
  right.copy(across);
  up.copy(above);
  back.copy(forward).negate();
  return out.makeBasis(right, up, back).setPosition(position.x, position.y, position.z);
}

/** What the models stand on. */
export interface Footing {
  readonly paths: Paths;
  readonly ground: Ground;
}

/** Leans a fence so that both of its ends meet the ground or path that it runs along. */
function fenceMatrix(fence: PlacedObject, footing: Footing | undefined, out: Matrix4): Matrix4 {
  const middle = tileMiddle(fence);
  const side = DIRECTIONS[facing(fence.rotation)] as Tile;
  const angle = rotationAngle(fence.rotation);
  // One end is this way along the fence, and the other is the opposite way.
  const [alongX, alongZ] = [Math.cos(angle), -Math.sin(angle)];
  const heightAt = (along: number): number => {
    const at = (out: number): [number, number] => [
      middle.x + side.x * TILE * out + alongX * along,
      middle.z + side.z * TILE * out + alongZ * along,
    ];
    if (!footing) return fence.level * LEVEL_HEIGHT;
    const { paths, ground } = footing;
    return (
      pathHeight(paths, ...at(0.499)) ??
      pathHeight(paths, ...at(0.501)) ??
      landHeight(ground.land, ...at(0.499))
    );
  };
  const [left, right] = [heightAt(-1.45), heightAt(1.45)];
  out.compose(
    place.set(middle.x + (side.x * TILE) / 2, (left + right) / 2, middle.z + (side.z * TILE) / 2),
    turn.setFromAxisAngle(UP, angle),
    ONE,
  );
  return out.multiply(lean.makeShear((right - left) / 2.9, 0, 0, 0, 0, 0));
}
const lean = new Matrix4();

/** One drawn copy: which model, where, and what its moving parts are doing. */
interface Copy {
  /** The same from frame to frame, so that detail levels can fade. */
  readonly key: string;
  readonly model: string;
  readonly matrix: Matrix4;
  readonly fullDetail: boolean;
  /** How far it reaches from its middle, in metres. Left out, it is as big as the whole model. */
  readonly size?: number;
  parts(put: (part: string, matrix: Matrix4) => void): void;
}

/** Draws every Ride, train, Stall and piece of scenery. Copies of one model are drawn together. */
export class ParkModels extends Group {
  #showsSheds = true;
  readonly #batches = new Map<string, ModelBatch>();
  readonly #fades = new Map<string, LevelFade>();
  readonly #used = new Set<string>();
  readonly #standIns = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new MeshStandardMaterial({ roughness: 0.9 }),
    MOST_STAND_INS,
  );
  readonly #colour = new Color();
  /** Things that never move are worked out once, because a park can have thousands. */
  #places = new WeakMap<PlacedObject, Matrix4>();
  #footing: Footing | undefined;
  #inside: number | undefined;
  #ornaments: readonly Ornament[] = [];
  /** False while a plain block stands in for a model, or a train is still to come. */
  isComplete = false;

  constructor() {
    super();
    this.#standIns.castShadow = true;
    this.#standIns.receiveShadow = true;
    this.#standIns.frustumCulled = false;
    this.#standIns.setColorAt(0, this.#colour);
    this.add(this.#standIns);
  }

  /** `ridden` is the Ride that the Avatar is on, which is always drawn in full. */
  update(
    objects: readonly PlacedObject[],
    view: MotionView | undefined,
    eye: Eye,
    seconds: number,
    ridden: number | undefined,
    footing: Footing | undefined,
    /** The building that the camera is inside. */
    inside?: number,
  ): void {
    this.#inside = inside;
    if (footing?.ground !== this.#footing?.ground) this.#places = new WeakMap();
    this.#footing = footing;
    for (const batch of this.#batches.values()) batch.begin();
    this.#standIns.count = 0;
    this.#used.clear();
    this.isComplete = true;
    for (const object of objects)
      this.#drawObject(object, view, eye, seconds, object.id === ridden);
    const gate = tileMiddle(GATE);
    this.#draw(
      {
        key: 'gate',
        model: 'park-gate',
        matrix: root.makeTranslation(gate.x, 0, PARK_EDGE + 0.4),
        fullDetail: false,
        parts: (put) => put('static', STILL),
      },
      eye,
      seconds,
    );
    this.#drawOrnaments(eye, seconds);
    if (view && footing) this.#drawLitter(view.snapshot.litter, footing, eye, seconds);
    for (const batch of this.#batches.values()) batch.end();
    this.#standIns.visible = this.#standIns.count > 0;
    this.#standIns.instanceMatrix.needsUpdate = true;
    if (this.#standIns.instanceColor) this.#standIns.instanceColor.needsUpdate = true;
    for (const key of this.#fades.keys()) if (!this.#used.has(key)) this.#fades.delete(key);
  }

  /** The decorations of a seasonal event. */
  dress(ornaments: readonly Ornament[]): void {
    this.#ornaments = ornaments;
  }

  #drawOrnaments(eye: Eye, seconds: number): void {
    for (const { key, model, position, turn: angle, size } of this.#ornaments) {
      root.compose(
        place.set(position.x, position.y, position.z),
        turn.setFromAxisAngle(UP, angle),
        up.set(size, size, size),
      );
      this.#draw(
        {
          key,
          model,
          matrix: root,
          fullDetail: false,
          parts: (put) => put('static', STILL),
        },
        eye,
        seconds,
      );
    }
  }

  /** Pass false while the Player works on the track inside a building. */
  showSheds(isShown: boolean): void {
    this.#showsSheds = isShown;
  }

  override dispose(): void {
    for (const batch of this.#batches.values()) batch.dispose();
    this.#standIns.geometry.dispose();
    this.#standIns.dispose();
  }

  #drawObject(
    object: PlacedObject,
    view: MotionView | undefined,
    eye: Eye,
    seconds: number,
    fullDetail: boolean,
  ): void {
    if (object.kind === 'coaster') {
      this.#drawCoaster(object, view, eye, seconds, fullDetail);
      return;
    }
    const definition = definitionOf(object);
    const matrix = this.#placeOf(object, definition.size);
    const poses =
      object.kind === 'ride'
        ? motionFor(object).parts(view?.rideSeconds(object.id) ?? 0, {
            ...view?.steered(object.id),
            trips: tripsOn(view, object),
          })
        : [];
    // Trains go so far from their station that each of their cars is a copy of its own.
    const isAway = wayOf(object) !== undefined;
    if (isAway) this.#drawCars(object, definition.model, matrix, poses, eye, seconds, fullDetail);
    const drawn = this.#draw(
      {
        key: `${object.id}`,
        model: definition.model,
        matrix,
        fullDetail: fullDetail || this.#inside === object.id,
        parts: (put) => {
          put('static', STILL);
          if (isAway) return;
          const isInside = this.#inside === object.id;
          if (isInside) put(INSIDE_PART, STILL);
          for (const pose of poses) {
            if (!isInside && pose.part.startsWith(INSIDE_PART)) continue;
            put(pose.part, partMatrix(pose, part));
          }
        },
      },
      eye,
      seconds,
    );
    if (drawn) return;
    const { width, depth } = turnedSize(definition.size, object.rotation);
    this.#standIn(
      spotMiddle(object, definition.size),
      width * TILE - 0.4,
      definition.height,
      depth * TILE - 0.4,
      definition.colour,
    );
  }

  #drawCars(
    { id }: PlacedObject,
    model: string,
    matrix: Matrix4,
    poses: readonly PartPose[],
    eye: Eye,
    seconds: number,
    fullDetail: boolean,
  ): void {
    poses.forEach((pose, index) => {
      this.#draw(
        {
          key: `${id} car ${index}`,
          model,
          matrix: carMatrix.multiplyMatrices(matrix, partMatrix(pose, part)),
          fullDetail,
          size: CAR_SIZE,
          parts: (put) => put(pose.part, STILL),
        },
        eye,
        seconds,
      );
    });
  }
  /** The mirrors inside a building, and the batch that draws the room round them. */
  mirrorsIn(object: PlacedObject): { batch: ModelBatch; panels: readonly Panel[] } | undefined {
    if (object.kind !== 'ride') return undefined;
    const { model, size } = definitionOf(object);
    const batch = this.#batches.get(model);
    if (!batch) return undefined;
    let panels = this.#panels.get(object);
    if (!panels) {
      panels = placePanels(panelsIn(batch.model), this.#placeOf(object, size));
      this.#panels.set(object, panels);
    }
    return panels.length > 0 ? { batch, panels } : undefined;
  }
  readonly #panels = new WeakMap<PlacedObject, readonly Panel[]>();

  #placeOf(object: PlacedObject, size: Size): Matrix4 {
    let matrix = this.#places.get(object);
    if (!matrix) {
      matrix = new Matrix4();
      if (isFence(object)) fenceMatrix(object, this.#footing, matrix);
      else {
        place.copy(spotMiddle(object, size));
        matrix.compose(place, turn.setFromAxisAngle(UP, rotationAngle(object.rotation)), ONE);
      }
      this.#places.set(object, matrix);
    }
    return matrix;
  }

  /** Scatters rubbish over the paths, in the same places from frame to frame. */
  #drawLitter(
    litter: MotionView['snapshot']['litter'],
    { ground }: Footing,
    eye: Eye,
    seconds: number,
  ): void {
    for (const [name, messes] of Object.entries(litter)) {
      const key = Number(name);
      const { x, z } = tileMiddle(tileOf(key));
      for (const model of ['litter', 'sick'] as const) {
        for (let piece = 0; piece < messes[model]; piece++) {
          const spin = key * 2.4 + piece * 2.1 + (model === 'sick' ? 1 : 0);
          const out = 0.35 + ((key * 7 + piece * 5) % 8) * 0.1;
          const [px, pz] = [x + Math.cos(spin) * out, z + Math.sin(spin) * out];
          root.compose(
            place.set(px, ground.heightAt(px, pz) + 0.03, pz),
            turn.setFromAxisAngle(UP, spin * 3),
            ONE,
          );
          this.#draw(
            {
              key: `${model} ${key} ${piece}`,
              model,
              matrix: root,
              fullDetail: false,
              parts: (put) => put('static', STILL),
            },
            eye,
            seconds,
          );
        }
      }
    }
  }

  #drawCoaster(
    coaster: PlacedCoaster,
    view: MotionView | undefined,
    eye: Eye,
    seconds: number,
    fullDetail: boolean,
  ): void {
    const style = styleOf(coaster.style);
    const theme = coasterThemeOf(coaster);
    this.#drawScenes(coaster, eye, seconds, fullDetail);
    if (hasStation(coaster)) {
      const start = trackOf(coaster).frames[0] as TrackFrame;
      place.copy(start.position).setY(coaster.level * LEVEL_HEIGHT);
      root.compose(place, turn.setFromAxisAngle(UP, rotationAngle(coaster.rotation)), ONE);
      const drawn = this.#draw(
        {
          key: `${coaster.id} station`,
          model: stationModelOf(coaster),
          matrix: root,
          fullDetail,
          parts: (put) => put('static', STILL),
        },
        eye,
        seconds,
      );
      if (!drawn) {
        const tiles = groundTiles(coaster).map(tileMiddle);
        const at = {
          x: tiles.reduce((sum, { x }) => sum + x, 0) / tiles.length,
          y: coaster.level * LEVEL_HEIGHT,
          z: tiles.reduce((sum, { z }) => sum + z, 0) / tiles.length,
        };
        const isTurned = coaster.rotation % 2 === 1;
        const [wide, long] = [2 * TILE - 0.4, STATION_LENGTH - 0.4];
        this.#standIn(
          at,
          isTurned ? long : wide,
          STATION_HEIGHT - 0.4,
          isTurned ? wide : long,
          COASTER_COLOUR,
        );
      }
    }
    this.#drawCrown(coaster, theme.shed?.crown, eye, seconds, fullDetail);
    const track = circuitOf(coaster);
    const train = track && view?.train(coaster.id, track.length);
    if (!track) return;
    const distance = train?.distance ?? track.station.stopAt;
    for (let car = 0; car < style.train.cars; car++) {
      const along = carDistance(track, style.train, distance, car);
      trackMatrix(frameAt(track, along), carMatrix);
      this.#draw(
        {
          key: `${coaster.id} car ${car}`,
          model: theme.car,
          matrix: carMatrix,
          fullDetail,
          parts: (put) => {
            put('car', STILL);
            // The seats of a spinning Coaster turn on top of a chassis that keeps to the rails.
            if (style.spin !== undefined)
              put('cab', part.makeRotationY(spinAt(style, track, along, car)));
            if (car === 0) put('nose', STILL);
            // Few trains have anything at the back.
            if (car === style.train.cars - 1) put('tail', STILL);
          },
        },
        eye,
        seconds,
      );
    }
  }

  /** Whatever stands on the roof of an indoor Coaster. */
  #drawCrown(
    coaster: PlacedCoaster,
    model: string | undefined,
    eye: Eye,
    seconds: number,
    fullDetail: boolean,
  ): void {
    if (model === undefined || !this.#showsSheds) return;
    const matrix = crownPlace(coaster, rotationAngle(coaster.rotation), root);
    if (!matrix) return;
    this.#draw(
      {
        key: `${coaster.id} crown`,
        model,
        matrix,
        fullDetail,
        parts: (put) => put('static', STILL),
      },
      eye,
      seconds,
    );
  }

  /** Models that stand over or beside the track, turned the same way as the train. */
  #drawScenes(coaster: PlacedCoaster, eye: Eye, seconds: number, fullDetail: boolean): void {
    scenesOf(coaster).forEach(({ scene, position, forward, right: across }, index) => {
      if (scene.kind !== 'model') return;
      right.set(across.x, 0, across.z);
      back.set(-forward.x, 0, -forward.z);
      root.makeBasis(right, UP, back).setPosition(position.x, position.y, position.z);
      const drawn = this.#draw(
        {
          key: `${coaster.id} scene ${index}`,
          model: scene.model,
          matrix: root,
          fullDetail,
          parts: (put) => put('static', STILL),
        },
        eye,
        seconds,
      );
      if (drawn) return;
      // A block here would be in the way of the train, so only something beside it gets one.
      const { across: aside, width, height, length } = scene;
      if (aside !== 0) this.#standIn(position, width, height, length, COASTER_COLOUR);
    });
  }

  /** Returns false if the model is not here yet, or could not be loaded. */
  #draw(copy: Copy, eye: Eye, seconds: number): boolean {
    let batch = this.#batches.get(copy.model);
    if (!batch) {
      const state = requestModel(copy.model);
      if (state.status !== 'ready') {
        this.isComplete = false;
        return false;
      }
      batch = new ModelBatch(state.model);
      batch.begin();
      this.#batches.set(copy.model, batch);
      this.add(batch);
    }
    this.#used.add(copy.key);
    const { bounds, levels } = batch.model;
    const reach = copy.size ?? bounds.radius;
    if (copy.size === undefined) centre.copy(bounds.center);
    else centre.set(0, 0, 0);
    centre.applyMatrix4(copy.matrix);
    // Things just out of sight can still throw a shadow into view.
    const isSeen = eye.canSee(centre.x, centre.y, centre.z, reach * 1.5);
    if (!copy.fullDetail && !isSeen) return true;
    const distance = Math.max(0.1, eye.position.distanceTo(centre) - reach * 0.6);
    const size = sizeOnScreen(reach, distance, eye.fieldOfView);
    const fade = stepLevel(
      this.#fades.get(copy.key),
      (current) =>
        copy.fullDetail ? 0 : chooseLevel(size * quality.plan.detail, current, levels.length),
      seconds,
    );
    this.#fades.set(copy.key, fade);
    const { matrix } = copy;
    const target = batch;
    const put = (level: number, share: number) =>
      copy.parts((name, local) =>
        target.place(level, name, drawn.multiplyMatrices(matrix, local), share),
      );
    if (fade.before === undefined) put(fade.level, 1);
    else {
      put(fade.level, fade.progress);
      put(fade.before, -fade.progress);
    }
    return true;
  }

  /** A plain block of the right size and colour. */
  #standIn(
    at: { x: number; y: number; z: number },
    wide: number,
    high: number,
    deep: number,
    colour: string,
  ) {
    const index = this.#standIns.count;
    if (index >= MOST_STAND_INS) return;
    drawn.compose(
      place.set(at.x, at.y + high / 2, at.z),
      turn.identity(),
      right.set(wide, high, deep),
    );
    this.#standIns.count = index + 1;
    this.#standIns.setMatrixAt(index, drawn);
    this.#standIns.setColorAt(index, this.#colour.set(colour));
  }
}

const drawn = new Matrix4();
