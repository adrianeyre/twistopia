import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  ConeGeometry,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
} from 'three';
import type { Material } from 'three';
import type { Ghost } from '../../build/controller.ts';
import { landHeight, landLevelOf } from '../../simulation/building/land.ts';
import type { Land } from '../../simulation/building/land.ts';
import type { Zones } from '../../simulation/building/zones.ts';
import { doorwaysOf, middleOf, trackOf } from '../../simulation/building/objects.ts';
import type { Attraction, PlacedCoaster, PlacedObject } from '../../simulation/building/objects.ts';
import type { TrackFrame } from '../../simulation/coaster/track.ts';
import { LEVEL_HEIGHT, TILE, tileKey, tileMiddle } from '../../simulation/grid.ts';
import type { Tile } from '../../simulation/grid.ts';
import { distance } from '../../simulation/vector.ts';
import type { Vector } from '../../simulation/vector.ts';
import { strip } from '../track/shapes.ts';
import { TrackView } from '../track/track-view.ts';
import { draw, empty, nameSign, numberSign, signOf } from './signs.ts';
import { ZoneMarks } from './zone-marks.ts';

/** Clear tiles have a tick, blocked ones have a cross, and selected ones only have corners. */
const PADS = {
  clear: (context: CanvasRenderingContext2D) => {
    context.fillStyle = 'rgb(60 150 235 / 45%)';
    context.fillRect(0, 0, 128, 128);
    context.strokeStyle = '#ffffff';
    context.lineWidth = 7;
    context.strokeRect(5, 5, 118, 118);
    context.lineWidth = 13;
    context.lineCap = context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(40, 67);
    context.lineTo(57, 84);
    context.lineTo(90, 46);
    context.stroke();
  },
  blocked: (context: CanvasRenderingContext2D) => {
    context.fillStyle = 'rgb(190 30 25 / 60%)';
    context.fillRect(0, 0, 128, 128);
    context.strokeStyle = '#ffffff';
    context.lineWidth = 7;
    context.setLineDash([16, 12]);
    context.strokeRect(5, 5, 118, 118);
    context.setLineDash([]);
    context.lineWidth = 16;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(38, 38);
    context.lineTo(90, 90);
    context.moveTo(90, 38);
    context.lineTo(38, 90);
    context.stroke();
  },
  selected: (context: CanvasRenderingContext2D) => {
    context.fillStyle = 'rgb(255 214 64 / 22%)';
    context.fillRect(0, 0, 128, 128);
    context.strokeStyle = '#ffd640';
    context.lineWidth = 9;
    context.strokeRect(4, 4, 120, 120);
  },
} as const;
type Pad = keyof typeof PADS;

export interface MarkedTile {
  readonly tile: Tile;
  readonly level: number;
}

/** Points across a tile, as shares of its width. Slopes bend only at the middle. */
const ACROSS = [-0.48, 0, 0.48] as const;

/** Square signs that lie over tiles, and follow the shape of the ground under them. */
class Pads extends Mesh<BufferGeometry, MeshBasicMaterial> {
  constructor(kind: Pad) {
    super(
      new BufferGeometry(),
      new MeshBasicMaterial({
        map: draw(128, PADS[kind]),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      }),
    );
    this.visible = false;
    this.frustumCulled = false;
    this.renderOrder = 2;
  }

  show(tiles: readonly MarkedTile[], land: Land): void {
    this.visible = tiles.length > 0;
    if (!this.visible) return;
    const [positions, uvs, indices] = [[], [], []] as [number[], number[], number[]];
    for (const { tile, level } of tiles) {
      const { x, z } = tileMiddle(tile);
      const isOnGround = level === landLevelOf(land, tileKey(tile));
      const first = uvs.length / 2;
      ACROSS.forEach((down, row) => {
        ACROSS.forEach((across, column) => {
          const [px, pz] = [x + across * TILE, z + down * TILE];
          const height = isOnGround ? landHeight(land, px, pz) : level * LEVEL_HEIGHT;
          // Over a lake, the sign lies on the water and not on its bed.
          positions.push(px, Math.max(height, level * LEVEL_HEIGHT - 0.6) + 0.09, pz);
          uvs.push(column / 2, 1 - row / 2);
          if (row === 2 || column === 2) return;
          const a = first + row * 3 + column;
          // Each quarter folds along the line from the middle of the tile to its corner.
          if (row === column) indices.push(a, a + 3, a + 4, a, a + 4, a + 1);
          else indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
        });
      });
    }
    this.geometry.dispose();
    this.geometry = new BufferGeometry();
    this.geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    this.geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    this.geometry.setIndex(indices);
  }

  free(): void {
    this.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
  }
}

const STRIPES = (background: string, stripe: string) => (context: CanvasRenderingContext2D) => {
  context.fillStyle = background;
  context.fillRect(0, 0, 64, 64);
  context.fillStyle = stripe;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(32, 0);
  context.lineTo(64, 32);
  context.lineTo(64, 64);
  context.lineTo(32, 32);
  context.lineTo(0, 32);
  context.fill();
};

/** A sleeve round a stretch of track, with stripes that run along it. */
function sleeve(frames: readonly TrackFrame[], material: Material, width = 1.5): Mesh {
  const geometry: BufferGeometry = strip(frames, 0, -0.1, width, 0.5);
  const position = geometry.getAttribute('position');
  const [first, second] = frames as [TrackFrame, TrackFrame];
  const spacing = distance(first.position, second.position);
  const uv = new Float32Array(position.count * 2);
  for (let index = 0; index < position.count; index++) {
    uv[index * 2] = index % 2;
    uv[index * 2 + 1] = ((Math.floor(index / 2) % frames.length) * spacing) / 1.6;
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return new Mesh(geometry, material);
}

/** Everything that build view draws on top of the park: previews, selection and track problems. */
export class Markers extends Group {
  readonly #pads: Readonly<Record<Pad, Pads>> = {
    clear: new Pads('clear'),
    blocked: new Pads('blocked'),
    selected: new Pads('selected'),
  };
  readonly #nextOk = stripes(STRIPES('rgb(60 150 235 / 70%)', 'rgb(150 205 255 / 70%)'));
  readonly #nextBad = stripes(STRIPES('rgb(190 30 25 / 85%)', 'rgb(255 255 255 / 85%)'));
  readonly #next = new Group();
  readonly #problems = new Group();
  readonly #preview = new Group();
  #ghost: Ghost | undefined;
  #marked: readonly MarkedTile[] | undefined;
  readonly #broken = new Group();
  readonly #zones = new ZoneMarks();
  #brokenIds = '';
  readonly #doorways = new Group();
  #doorwaysKey = '';
  /** Points down at the person who is selected. */
  readonly #arrow = new Mesh(
    new ConeGeometry(0.22, 0.5, 4).rotateX(Math.PI),
    new MeshBasicMaterial({ color: '#ffd640', toneMapped: false }),
  );
  #tested: string | undefined;
  #track: { view: TrackView; coaster: PlacedCoaster } | undefined;

  constructor() {
    super();
    this.add(...Object.values(this.#pads), this.#next, this.#problems, this.#preview);
    this.#arrow.visible = false;
    this.add(this.#broken, this.#arrow, this.#zones, this.#doorways);
  }

  /** `marked` is a new list whenever the selection changes. */
  update(
    ghost: Ghost | undefined,
    marked: readonly MarkedTile[],
    land: Land,
    objects: readonly PlacedObject[],
  ): void {
    if (ghost !== this.#ghost) {
      this.#ghost = ghost;
      const over = ghost?.land ?? land;
      this.#pads.clear.show(ghost?.tiles.filter(({ ok }) => ok) ?? [], over);
      this.#pads.blocked.show(ghost?.tiles.filter(({ ok }) => !ok) ?? [], over);
      empty(this.#next);
      if (ghost && ghost.track.length > 1) {
        this.#next.add(sleeve(ghost.track, ghost.ok ? this.#nextOk : this.#nextBad));
      }
      const [first] = ghost?.objects ?? [];
      this.#previewTrack(first?.kind === 'coaster' ? first : undefined);
    }
    if (marked !== this.#marked) {
      this.#marked = marked;
      this.#pads.selected.show(marked, land);
    }
    this.#showProblems(objects);
  }

  /** `isMarking` is true while the Player has a zone tool, which shows more. */
  showZones(zones: Zones, land: Land, isMarking: boolean): void {
    this.#zones.update(zones, land, isMarking);
  }

  /** Puts the arrow over somebody's head, or takes it away. */
  pointAt(person: Vector | undefined): void {
    this.#arrow.visible = person !== undefined;
    if (person) this.#arrow.position.set(person.x, person.y + 2.4, person.z);
  }

  /** Names the way in and the way out, which otherwise differ only by colour. */
  showDoorways(rides: readonly Attraction[]): void {
    const key = rides
      .map(({ id, x, z, rotation, level }) => [id, x, z, rotation, level].join(' '))
      .join();
    if (key === this.#doorwaysKey) return;
    this.#doorwaysKey = key;
    empty(this.#doorways);
    for (const ride of rides) {
      const doorways = doorwaysOf(ride);
      if (!doorways) continue;
      const signs = [
        ['In', '#3fae63', doorways.entrance],
        ['Out', '#3c96eb', doorways.exit],
      ] as const;
      for (const [name, colour, { gate }] of signs) {
        const sign = signOf(nameSign(name, colour), 0.13);
        sign.position.set(gate.x, gate.y + 3.4, gate.z);
        this.#doorways.add(sign);
      }
    }
  }

  /** Puts a sign over every Ride that has broken down. */
  showBroken(broken: readonly PlacedObject[]): void {
    const ids = broken.map(({ id, x, z }) => `${id} ${x} ${z}`).join();
    if (ids === this.#brokenIds) return;
    this.#brokenIds = ids;
    empty(this.#broken);
    for (const object of broken) {
      const { x, y, z } = middleOf(object);
      const sign = signOf(numberSign('!'));
      sign.position.set(x, y + 11, z);
      this.#broken.add(sign);
    }
  }

  override dispose(): void {
    for (const pads of Object.values(this.#pads)) pads.free();
    for (const group of [this.#next, this.#problems, this.#broken, this.#doorways]) empty(group);
    this.#arrow.geometry.dispose();
    this.#arrow.material.dispose();
    for (const material of [this.#nextOk, this.#nextBad]) {
      material.map?.dispose();
      material.dispose();
    }
    this.#track?.view.dispose();
    this.#zones.free();
  }

  /** Sliding a preview about only moves it. Its track is built again when it turns. */
  #previewTrack(coaster: PlacedCoaster | undefined): void {
    const known = this.#track;
    if (
      known &&
      (!coaster ||
        known.coaster.rotation !== coaster.rotation ||
        known.coaster.level !== coaster.level ||
        known.coaster.theme !== coaster.theme ||
        JSON.stringify(known.coaster.pieces) !== JSON.stringify(coaster.pieces))
    ) {
      this.#preview.remove(known.view);
      known.view.dispose();
      this.#track = undefined;
    }
    if (!coaster) return;
    if (!this.#track) {
      this.#track = { view: new TrackView(coaster), coaster };
      this.#preview.add(this.#track.view);
    }
    const { view, coaster: built } = this.#track;
    view.position.set((coaster.x - built.x) * TILE, 0, (coaster.z - built.z) * TILE);
  }

  #showProblems(objects: readonly PlacedObject[]): void {
    const coasters = objects.filter((object) => object.kind === 'coaster');
    const signature = coasters
      .map(
        ({ id, x, z, rotation, test }) =>
          `${id} ${x} ${z} ${rotation} ${JSON.stringify(test?.problems ?? [])}`,
      )
      .join();
    if (signature === this.#tested) return;
    this.#tested = signature;
    empty(this.#problems);
    for (const coaster of coasters) {
      const layout = trackOf(coaster);
      coaster.test?.problems.forEach(({ from, to }, number) => {
        const frames = layout.frames.filter((_, index) => {
          const distance = layout.distances[index] ?? 0;
          return distance >= from - 1 && distance <= to + 1;
        });
        const middle = frames[Math.floor(frames.length / 2)];
        if (!middle || frames.length < 2) return;
        this.#problems.add(sleeve(frames, this.#nextBad, 2.1));
        const sign = signOf(numberSign(number + 1));
        sign.position.set(middle.position.x, middle.position.y + 3, middle.position.z);
        this.#problems.add(sign);
      });
    }
  }
}

function stripes(paint: (context: CanvasRenderingContext2D) => void): MeshBasicMaterial {
  const map = draw(64, paint);
  map.wrapS = map.wrapT = RepeatWrapping;
  return new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
}
