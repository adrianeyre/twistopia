import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Path,
  Shape,
  ShapeGeometry,
} from 'three';
import type { Material, Object3D } from 'three';
import {
  DIRECTIONS,
  GATE,
  LEVEL_HEIGHT,
  TILE,
  tileKey,
  tileMiddle,
  tileOf,
} from '../../simulation/grid.ts';
import type { Ground as GroundShape } from '../../simulation/building/ground.ts';
import { landHeight, landLevelOf } from '../../simulation/building/land.ts';
import type { Land } from '../../simulation/building/land.ts';
import type { Zones } from '../../simulation/building/zones.ts';
import { THEMES, themeOf } from '../../simulation/content/catalogue.ts';
import type { Paving, Theme } from '../../simulation/content/schema.ts';
import {
  ALL_PLOTS,
  HOME_PLOTS,
  PLOT_TILES,
  owns,
  parkBounds,
  plotBounds,
  plotCorner,
} from '../../simulation/building/plots.ts';
import type { Bounds, Plots } from '../../simulation/building/plots.ts';
import { edgeSteps, pathHeight } from '../../simulation/building/paths.ts';
import type { Paths } from '../../simulation/building/paths.ts';
import { tilesOverTrack } from '../../simulation/building/occupancy.ts';
import type { PlacedObject } from '../../simulation/building/objects.ts';
import { addLampLight } from '../night.ts';
import { Timbers } from '../track/timbers.ts';
import { stonework } from './paving.ts';
import { Terrain } from './terrain.ts';

/** Grass that varies from close up to far away, drawn by the shader so that it needs no files. */
function grass(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float soil;\nattribute float mown;\nvarying float vSoil;\nvarying float vMown;\nvarying vec3 vPlace;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSoil = soil;\nvMown = mown;\nvPlace = (modelMatrix * vec4(position, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vPlace;
        varying float vSoil;
        varying float vMown;
        float hashG(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float noiseG(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hashG(i), hashG(i + vec2(1, 0)), f.x), mix(hashG(i + vec2(0, 1)), hashG(i + vec2(1, 1)), f.x), f.y);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        vec2 p = vPlace.xz;
        float pixel = length(fwidth(p));
        float broad = noiseG(p * 0.035) * 0.6 + noiseG(p * 0.11 + 7.0) * 0.4;
        float tufts = noiseG(p * 1.7) * 0.5 + noiseG(p * 5.3) * 0.5;
        float blades = noiseG(p * vec2(38.0, 17.0)) * 0.55 + noiseG(p * vec2(19.0, 43.0)) * 0.45;
        // Mown stripes inside the park, and rough meadow outside.
        float inside = step(0.5, vMown);
        float mown = smoothstep(-0.12, 0.12, sin(p.x * ${(Math.PI / 6).toFixed(5)})) * 2.0 - 1.0;
        vec3 colour = mix(vec3(0.085, 0.19, 0.03), vec3(0.17, 0.29, 0.05), broad);
        colour *= 0.86 + tufts * 0.28 * (1.0 - smoothstep(0.1, 0.8, pixel));
        colour *= 1.0 + (blades - 0.5) * 0.65 * (1.0 - smoothstep(0.008, 0.05, pixel));
        colour *= 1.0 + mown * 0.045 * inside;
        colour = mix(colour * vec3(1.12, 1.0, 0.8), colour, inside);
        // Earth and sand, where the grass has gone.
        vec3 earth = mix(vec3(0.21, 0.15, 0.08), vec3(0.34, 0.26, 0.15), broad) * (0.8 + tufts * 0.4);
        colour = mix(colour, earth, smoothstep(0.2, 0.8, vSoil));
        colour *= 1.0 - uWet * 0.22;
        // Fallen leaves for Halloween.
        float fallen = smoothstep(0.5, 0.72, noiseG(p * 0.16 + 3.0) * 0.6 + noiseG(p * 3.1) * 0.4);
        vec3 leaves = mix(vec3(0.36, 0.13, 0.03), vec3(0.5, 0.28, 0.05), noiseG(p * 6.0));
        colour = mix(colour, mix(colour * vec3(1.25, 0.92, 0.7), leaves, fallen * 0.7), uAutumn * 0.8);
        // Snow lies deep on the level, and thinner where the ground is steep.
        float deep = 0.8 + 0.2 * smoothstep(0.25, 0.6, broad * 0.6 + tufts * 0.4);
        vec3 white = mix(vec3(0.74, 0.81, 0.9), vec3(0.88, 0.92, 0.96), broad * 0.6 + tufts * 0.4);
        colour = mix(colour, white, uSnow * deep * 0.95);
        diffuseColor.rgb = colour;`,
      );
    addLampLight(shader);
  };
  material.customProgramCacheKey = () => 'twistopia-grass';
  return material;
}

/** How paths look where no theme says otherwise. */
const PLAIN: Pick<Theme, 'paving' | 'kerb' | 'rail' | 'post'> = {
  paving: {
    path: {
      style: 'bricks',
      rows: 4,
      tones: ['#c9b592', '#d3c1a0', '#c0aa86', '#cdbb9a'],
      gaps: '#9d8a6b',
    },
    queue: {
      style: 'bricks',
      rows: 8,
      tones: ['#8d9aa6', '#97a4b0', '#84919d', '#9ca8b3'],
      gaps: '#66727d',
    },
  },
  kerb: '#b7a98c',
  rail: '#f2efe6',
  post: '#2f7d47',
};
/** Plain queue lines have kerbs of their own. */
const QUEUE_KERB = '#7c8791';
const WALL: Paving = {
  style: 'bricks',
  rows: 4,
  tones: ['#8f8778', '#9b9282', '#857d6f', '#a39a89'],
  gaps: '#5d564b',
};

const NO_LAND: Land = {};
/** From the edge of the land to the fence, in metres. */
const FENCE_OUT = 0.4;
/** Lengths of fence along one side of a plot. */
const POSTS = 26;

/** Goes round a rectangle on the ground. A shape is drawn upright, so its Y is the other way. */
function outline(path: Path, { minX, maxX, minZ, maxZ }: Bounds): void {
  path.moveTo(minX, -maxZ);
  path.lineTo(minX, -minZ);
  path.lineTo(maxX, -minZ);
  path.lineTo(maxX, -maxZ);
  path.closePath();
}

/** The fields round the park and in between its plots, which are always level. */
function meadow(material: Material, plots: Plots): Mesh {
  const around = new Shape().absarc(0, 0, 900, 0, Math.PI * 2);
  const hole = new Path();
  outline(hole, parkBounds(ALL_PLOTS));
  around.holes.push(hole);
  const fields = ALL_PLOTS.filter((plot) => !plots.includes(plot)).map((plot) => {
    const field = new Shape();
    outline(field, plotBounds(plot));
    return field;
  });
  const geometry = new ShapeGeometry([around, ...fields], 96);
  const { count } = geometry.getAttribute('position');
  for (const name of ['soil', 'mown']) {
    geometry.setAttribute(name, new Float32BufferAttribute(new Float32Array(count), 1));
  }
  const field = new Mesh(geometry, material);
  field.rotation.x = -Math.PI / 2;
  field.receiveShadow = true;
  return field;
}

/** A fence along every side where the park's land ends, just outside it. */
function boundaryFence(plots: Plots): Object3D {
  const fence = new Timbers();
  const gate = tileMiddle(GATE);
  for (const plot of plots) {
    const { minX, maxX, minZ, maxZ } = plotBounds(plot);
    const corner = plotCorner(plot);
    const [x, z] = [(minX + maxX) / 2, (minZ + maxZ) / 2];
    const half = (maxX - minX) / 2;
    for (const side of DIRECTIONS) {
      const next = { x: corner.x + side.x * PLOT_TILES, z: corner.z + side.z * PLOT_TILES };
      if (owns(plots, next)) continue;
      const out = half + FENCE_OUT;
      const at = (along: number, y: number) => ({
        x: x + side.x * out - side.z * along,
        y,
        z: z + side.z * out + side.x * along,
      });
      // It goes on past the end of the plot, unless the next plot has a fence that comes to meet it.
      const reach = (way: 1 | -1): number => {
        const beyond = {
          x: corner.x - side.z * way * PLOT_TILES,
          z: corner.z + side.x * way * PLOT_TILES,
        };
        const outside = { x: beyond.x + side.x * PLOT_TILES, z: beyond.z + side.z * PLOT_TILES };
        if (owns(plots, outside)) return half - FENCE_OUT;
        return owns(plots, beyond) ? half : half + FENCE_OUT;
      };
      const [start, end] = [-reach(-1), reach(1)];
      for (let post = 0; post < POSTS; post++) {
        const from = start + ((end - start) * post) / POSTS;
        const to = start + ((end - start) * (post + 1)) / POSTS;
        const middle = at((from + to) / 2, 0);
        // Leave room for the gate, on the side facing +Z.
        const isGate = side.z === 1 && middle.z > gate.z && Math.abs(middle.x - gate.x) < 5;
        if (isGate) continue;
        fence.bar(at(from, 0), at(from, 1.25), 0.14, 0.14, '#7d5a38');
        for (const y of [0.45, 0.95]) fence.bar(at(from, y), at(to, y), 0.05, 0.13, '#a07a50');
      }
    }
  }
  return fence.build('wood');
}

function empty(group: Group): void {
  for (const child of [...group.children]) {
    (child as Mesh<BufferGeometry, Material>).geometry.dispose();
    group.remove(child);
  }
}

/** Just enough to stop paths and grass from flickering through each other. */
const RAISED = 0.025;

/** Grass, paths, and the wooden supports of raised paths. */
export class Ground extends Group {
  readonly #grass = grass();
  readonly #wall = stonework(WALL);
  /** Made when a path first needs them. */
  readonly #paving = new Map<Paving, MeshStandardMaterial>();
  readonly #terrain = new Terrain(this.#grass, this.#wall);
  readonly #paths = new Group();
  /** The fence all round the park, and the fields outside it. */
  readonly boundary = new Group();
  readonly #fields = new Group();
  #plots: Plots | undefined;
  #drawn: { paths: Paths; land: Land; zones: Zones; over: string } | undefined;
  #over: { version: number; tiles: ReadonlySet<number> } | undefined;

  constructor() {
    super();
    this.add(this.#fields, this.#terrain, this.#paths, this.boundary);
  }

  /** The fields and the fence, which only change when the Player buys land. */
  #surround(plots: Plots): void {
    if (this.#plots === plots) return;
    this.#plots = plots;
    empty(this.#fields);
    empty(this.boundary);
    this.#fields.add(meadow(this.#grass, plots));
    this.boundary.add(boundaryFence(plots));
  }

  /** `rippleSeconds` moves the water on, and is 0 for a Player who asked for less motion. */
  update(
    paths: Paths,
    zones: Zones,
    ground: GroundShape | undefined,
    objects: readonly PlacedObject[],
    version: number,
    rippleSeconds: number,
    plots: Plots = HOME_PLOTS,
  ): void {
    this.#surround(plots);
    this.#terrain.update(ground, plots, version, rippleSeconds);
    const land = ground?.land ?? NO_LAND;
    if (this.#over?.version !== version) {
      this.#over = { version, tiles: tilesOverTrack({ objects, paths, land, plots }) };
    }
    const over = [...this.#over.tiles].join();
    const drawn = this.#drawn;
    if (
      drawn?.paths === paths &&
      drawn.land === land &&
      drawn.zones === zones &&
      drawn.over === over
    )
      return;
    this.#drawn = { paths, land, zones, over };
    this.#clear();
    for (const theme of [undefined, ...THEMES]) {
      for (const kind of ['path', 'queue'] as const) {
        const isHere = (key: number) => paths[key]?.kind === kind && zones[key] === theme?.id;
        const geometry = pathGeometry(paths, isHere);
        if (!geometry) continue;
        const mesh = new Mesh(geometry, this.#stonework((theme ?? PLAIN).paving[kind]));
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        this.#paths.add(mesh);
      }
    }
    this.#paths.add(...edging(paths, land, zones, this.#over.tiles));
  }

  #stonework(look: Paving): MeshStandardMaterial {
    let material = this.#paving.get(look);
    if (!material) {
      material = stonework(look);
      this.#paving.set(look, material);
    }
    return material;
  }

  override dispose(): void {
    this.#clear();
    empty(this.#fields);
    empty(this.boundary);
    this.#terrain.dispose();
    this.#grass.dispose();
    for (const material of [this.#wall, ...this.#paving.values()]) {
      material.map?.dispose();
      material.dispose();
    }
  }

  #clear(): void {
    empty(this.#paths);
  }
}

/** The tops of some of the tiles, following the slopes that people walk on. */
function pathGeometry(
  paths: Paths,
  isIncluded: (key: number) => boolean,
): BufferGeometry | undefined {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const PARTS = 2;
  for (const [name, tile] of Object.entries(paths)) {
    if (!isIncluded(Number(name))) continue;
    const middle = tileMiddle(tileOf(Number(name)));
    const isSloped = edgeSteps(paths, Number(name)).some((step) => step);
    const parts = isSloped ? PARTS * 2 : 1;
    const first = positions.length / 3;
    for (let row = 0; row <= parts; row++) {
      for (let column = 0; column <= parts; column++) {
        const [u, v] = [column / parts, row / parts];
        // Stay just inside the tile, so that the height belongs to this tile and not the next.
        const inside = (share: number) => (share - 0.5) * (TILE - 0.0001);
        const [x, z] = [middle.x + inside(u), middle.z + inside(v)];
        positions.push(x, (pathHeight(paths, x, z) ?? tile.level * LEVEL_HEIGHT) + RAISED, z);
        uvs.push(x / 1.5, z / 1.5);
        if (row === parts || column === parts) continue;
        const a = first + row * (parts + 1) + column;
        indices.push(a, a + parts + 1, a + 1, a + 1, a + parts + 1, a + parts + 2);
      }
    }
  }
  if (indices.length === 0) return undefined;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Kerbs round paths, rails along queue lines, and legs and railings where a path is raised. */
function edging(paths: Paths, land: Land, zones: Zones, over: ReadonlySet<number>) {
  const [stone, wood, metal] = [new Timbers(), new Timbers(), new Timbers()];
  for (const [name, tile] of Object.entries(paths)) {
    const key = Number(name);
    const middle = tileMiddle(tileOf(key));
    const steps = edgeSteps(paths, key);
    const isRaised = isAboveGround(paths, land, key);
    const theme = themeOf(zones[key]);
    const { kerb, rail, post } = theme ?? PLAIN;
    if (isRaised) {
      for (const [dx, dz] of [
        [-1.3, -1.3],
        [1.3, -1.3],
        [-1.3, 1.3],
        [1.3, 1.3],
      ] as const) {
        const [x, z] = [middle.x + dx, middle.z + dz];
        const top = (pathHeight(paths, x, z) ?? 0) - 0.1;
        const foot = landHeight(land, x, z);
        if (top > foot + 0.2 && !over.has(key)) {
          wood.bar({ x, y: foot - 0.1, z }, { x, y: top, z }, 0.18, 0.18, '#86592f');
        }
      }
    }
    if (isRaised) beams(paths, key, over.has(key), wood);
    DIRECTIONS.forEach((direction, index) => {
      const linked =
        tile.kind === 'queue' ? ((tile.links >> index) & 1) === 1 : steps[index] !== undefined;
      const next =
        paths[tileKey({ x: tileOf(key).x + direction.x, z: tileOf(key).z + direction.z })];
      const joins = steps[index] !== undefined;
      // A queue line stays open only at its ends, where people come in and go out.
      const isQueueEnd =
        tile.kind === 'queue' && !linked && next?.kind === 'path' && joins && links(tile.links) < 2;
      if (linked && (tile.kind === 'queue' || next?.kind === 'path' || joins)) {
        if (tile.kind === 'path' && next?.kind === 'queue') return;
        return;
      }
      if (isQueueEnd) return;
      const inset = 0.06;
      const point = (along: number): { x: number; y: number; z: number } => {
        const x = middle.x + direction.x * (TILE / 2 - inset) + direction.z * along;
        const z = middle.z + direction.z * (TILE / 2 - inset) + direction.x * along;
        return { x, y: pathHeight(paths, x, z) ?? 0, z };
      };
      const [from, centre, to] = [point(-1.49), point(0), point(1.49)];
      const lift = (at: { x: number; y: number; z: number }, y: number) => ({ ...at, y: at.y + y });
      for (const [a, b] of [
        [from, centre],
        [centre, to],
      ] as const) {
        stone.bar(
          lift(a, 0.02),
          lift(b, 0.02),
          0.13,
          isRaised ? 0.26 : 0.12,
          tile.kind === 'queue' && !theme ? QUEUE_KERB : kerb,
        );
        if (tile.kind === 'queue' || isRaised) {
          metal.bar(lift(a, 1), lift(b, 1), 0.045, 0.045, rail);
          metal.bar(lift(a, 0.55), lift(b, 0.55), 0.03, 0.03, rail);
        }
      }
      if (tile.kind === 'queue' || isRaised) {
        for (const at of [from, centre]) metal.bar(at, lift(at, 1.04), 0.06, 0.06, post);
      }
    });
  }
  return [stone.build('matte'), wood.build('wood'), metal.build('metal')];
}

/**
 * Beams along the underside of a raised path, both ways, and following its slopes. They are deeper
 * where a train passes under it, because there they reach from the legs on one side to the other.
 */
function beams(paths: Paths, key: number, isSpan: boolean, wood: Timbers): void {
  const middle = tileMiddle(tileOf(key));
  const depth = isSpan ? 0.34 : 0.2;
  const at = (x: number, z: number) => ({
    x,
    y: (pathHeight(paths, x, z) ?? 0) - depth / 2 - 0.03,
    z,
  });
  for (const side of [-1.3, 1.3]) {
    for (const [from, to] of [
      [-1.499, 0],
      [0, 1.499],
    ] as const) {
      wood.bar(
        at(middle.x + from, middle.z + side),
        at(middle.x + to, middle.z + side),
        0.16,
        depth,
        '#76502c',
      );
      wood.bar(
        at(middle.x + side, middle.z + from),
        at(middle.x + side, middle.z + to),
        0.16,
        depth,
        '#76502c',
      );
    }
  }
}

/** True for a path that stands clear of the ground anywhere, so that it needs legs and railings. */
function isAboveGround(paths: Paths, land: Land, key: number): boolean {
  if ((paths[key]?.level ?? 0) > landLevelOf(land, key)) return true;
  const { x, z } = tileMiddle(tileOf(key));
  return DIRECTIONS.some((side) => {
    const [px, pz] = [x + side.x * TILE * 0.49, z + side.z * TILE * 0.49];
    return (pathHeight(paths, px, pz) ?? -Infinity) > landHeight(land, px, pz) + 0.25;
  });
}

const links = (bits: number) => [0, 1, 2, 3].reduce((sum, bit) => sum + ((bits >> bit) & 1), 0);
