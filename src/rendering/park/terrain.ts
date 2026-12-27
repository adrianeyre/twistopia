import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
} from 'three';
import type { Material } from 'three';
import { landLevelOf, waterHeight } from '../../simulation/building/land.ts';
import type { Profile } from '../../simulation/building/land.ts';
import { PLOT_TILES, plotCorner } from '../../simulation/building/plots.ts';
import type { Plots } from '../../simulation/building/plots.ts';
import type { Dig, Ground, TileShape } from '../../simulation/building/ground.ts';
import {
  DIRECTIONS,
  LEVEL_HEIGHT,
  WORLD,
  TILE,
  beside,
  tileKey,
  tileMiddle,
  tileOf,
} from '../../simulation/grid.ts';
import { surroundings } from '../night.ts';
import { RIPPLE_FUNCTION, ripples } from '../water.ts';

const HALF = TILE / 2;

/** The keys of all the tiles in a plot. */
function tilesOf(plot: number): number[] {
  const { x, z } = plotCorner(plot);
  return Array.from({ length: PLOT_TILES * PLOT_TILES }, (_, index) =>
    tileKey({ x: x + (index % PLOT_TILES), z: z + Math.floor(index / PLOT_TILES) }),
  );
}

/** Heights nearer than this belong to one smooth surface. */
const SAME = 0.01;
const FLAT: TileShape = { middle: 0, edges: DIRECTIONS.map(() => [0, 0, 0]) };
const NORTH = 0;
const EAST = 1;
const SOUTH = 2;
const WEST = 3;

/** The shape of the land, with joined corners so that hills look smooth. */
class Surface {
  readonly #positions: number[] = [];
  readonly #soil: number[] = [];
  readonly #indices: number[] = [];
  /** Points are half a tile apart. Each place can have several, where the ground has a step. */
  readonly #known = new Map<number, number[]>();

  tile(key: number, { middle, edges }: TileShape, soilBelow: number): void {
    const { x, z } = tileOf(key);
    const at = (across: number, down: number, height: number) =>
      this.#point(x * 2 + 1 + across, z * 2 + 1 + down, height, soilBelow);
    const [north, east, south, west] = edges as [Profile, Profile, Profile, Profile];
    const isFlat = edges.every((edge) => edge.every((height) => Math.abs(height - middle) < SAME));
    if (isFlat) {
      const [a, b, c, d] = [
        at(-1, -1, middle),
        at(1, -1, middle),
        at(1, 1, middle),
        at(-1, 1, middle),
      ];
      this.#indices.push(a, c, b, a, d, c);
      return;
    }
    const centre = at(0, 0, middle);
    // Clockwise from the corner with the lowest numbers.
    const rim = [
      at(-1, -1, north[0]),
      at(0, -1, north[1]),
      at(1, -1, north[2]),
      at(1, 0, east[1]),
      at(1, 1, south[2]),
      at(0, 1, south[1]),
      at(-1, 1, south[0]),
      at(-1, 0, west[1]),
    ];
    rim.forEach((point, index) => {
      this.#indices.push(centre, rim[(index + 1) % rim.length] as number, point);
    });
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.#positions, 3));
    geometry.setAttribute('soil', new Float32BufferAttribute(this.#soil, 1));
    const mown = new Float32Array(this.#soil.length).fill(1);
    geometry.setAttribute('mown', new Float32BufferAttribute(mown, 1));
    geometry.setIndex(this.#indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  #point(column: number, row: number, height: number, soilBelow: number): number {
    const place = row * WORLD.tiles * 4 + column;
    let list = this.#known.get(place);
    if (!list) this.#known.set(place, (list = []));
    for (const index of list) {
      if (Math.abs((this.#positions[index * 3 + 1] as number) - height) < SAME) return index;
    }
    const index = this.#soil.length;
    const origin = tileMiddle({ x: 0, z: 0 });
    this.#positions.push(origin.x + (column - 1) * HALF, height, origin.z + (row - 1) * HALF);
    this.#soil.push(height < soilBelow ? 1 : 0);
    list.push(index);
    return index;
  }
}

/** Upright faces, and the floors and roofs of tunnels, with stones a metre or so across. */
class Stonework {
  readonly #positions: number[] = [];
  readonly #uvs: number[] = [];
  readonly #shades: number[] = [];
  readonly #indices: number[] = [];

  /** A strip of wall. `bottom` and `top` have a height for each of the three points. */
  wall(
    points: readonly { readonly x: number; readonly z: number }[],
    bottom: readonly number[],
    top: readonly number[],
  ): void {
    if (points.every((_, index) => (top[index] ?? 0) - (bottom[index] ?? 0) < SAME)) return;
    const first = this.#uvs.length / 2;
    const isAlongX = Math.abs((points[0]?.x ?? 0) - (points.at(-1)?.x ?? 0)) > SAME;
    points.forEach(({ x, z }, index) => {
      const low = bottom[index] as number;
      const high = Math.max(low, top[index] as number);
      const along = isAlongX ? x : z;
      this.#positions.push(x, low, z, x, high, z);
      this.#shades.push(1, 1, 1, 1, 1, 1);
      this.#uvs.push(along / 2, low / 2, along / 2, high / 2);
      if (index === 0) return;
      const at = first + index * 2;
      this.#indices.push(at - 2, at, at - 1, at, at + 1, at - 1);
    });
  }

  /** A level slab over a whole tile. `shade` darkens a roof, which no light from the sky reaches. */
  slab(key: number, height: number, shade = 1): void {
    const { x, z } = tileMiddle(tileOf(key));
    const first = this.#uvs.length / 2;
    for (const [dx, dz] of [
      [-HALF, -HALF],
      [HALF, -HALF],
      [HALF, HALF],
      [-HALF, HALF],
    ] as const) {
      this.#positions.push(x + dx, height, z + dz);
      this.#uvs.push((x + dx) / 2, (z + dz) / 2);
      this.#shades.push(shade, shade, shade);
    }
    this.#indices.push(first, first + 2, first + 1, first, first + 3, first + 2);
  }

  build(): BufferGeometry | undefined {
    if (this.#indices.length === 0) return undefined;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.#positions, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.#uvs, 2));
    geometry.setAttribute('color', new Float32BufferAttribute(this.#shades, 3));
    geometry.setIndex(this.#indices);
    geometry.computeVertexNormals();
    return geometry;
  }
}

/** The open space in a tunnel, or nothing for a tile without one. */
const tunnelOf = (dig: Dig | undefined) =>
  dig?.ceiling === undefined ? undefined : { floor: dig.floor, ceiling: dig.ceiling };

const NOWHERE = { floor: Infinity, ceiling: Infinity };

/**
 * Puts a wall between two tiles wherever one has ground and the other has open air. That covers the
 * sides of cuttings and tunnels, and leaves the mouth of each tunnel open.
 */
function wallBetween(
  stones: Stonework,
  points: readonly { x: number; z: number }[],
  a: Profile,
  b: Profile,
  tunnelA: { floor: number; ceiling: number } | undefined,
  tunnelB: { floor: number; ceiling: number } | undefined,
): void {
  const isLower = a[0] + a[1] + a[2] < b[0] + b[1] + b[2];
  const [low, high] = isLower ? [a, b] : [b, a];
  const inHigh = (isLower ? tunnelB : tunnelA) ?? NOWHERE;
  const limit = (values: Profile, to: number) => values.map((value) => Math.min(value, to));
  stones.wall(points, low, limit(high, inHigh.floor));
  if (inHigh !== NOWHERE) {
    stones.wall(
      points,
      low.map((value) => Math.max(value, inHigh.ceiling)),
      high,
    );
  }
  for (const [own, surface, other] of [
    [tunnelA, b, tunnelB],
    [tunnelB, a, tunnelA],
  ] as const) {
    if (!own) continue;
    const beyond = other ?? NOWHERE;
    const top = limit(surface, own.ceiling);
    const from = points.map(() => own.floor);
    stones.wall(
      points,
      from,
      top.map((value) => Math.min(value, beyond.floor)),
    );
    if (other)
      stones.wall(
        points,
        from.map((value) => Math.max(value, beyond.ceiling)),
        top,
      );
  }
}

/** The points along one side of a tile, from low to high numbers, as profiles list them. */
function sideOf(key: number, direction: number) {
  const { x, z } = tileMiddle(tileOf(key));
  const step = DIRECTIONS[direction] as { x: number; z: number };
  return [-HALF, 0, HALF].map((along) =>
    step.x === 0 ? { x: x + along, z: z + step.z * HALF } : { x: x + step.x * HALF, z: z + along },
  );
}

function water(ground: Ground): BufferGeometry | undefined {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const [name, { water: isWet }] of Object.entries(ground.land)) {
    if (!isWet) continue;
    const { x, z } = tileMiddle(tileOf(Number(name)));
    const y = waterHeight(ground.land, Number(name));
    const first = positions.length / 3;
    positions.push(x - HALF, y, z - HALF, x + HALF, y, z - HALF);
    positions.push(x + HALF, y, z + HALF, x - HALF, y, z + HALF);
    indices.push(first, first + 2, first + 1, first, first + 3, first + 2);
  }
  if (indices.length === 0) return undefined;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Clear blue water with slow ripples, worked out in the shader. */
function waterMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: '#2f7f95',
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.84,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, ripples, surroundings);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 vPlace;\nuniform float uWet;\n${RIPPLE_FUNCTION}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
        vec2 slope = rippleAt(vPlace, 0.05 + uWet * 0.05);
        normal = normalize(normal + (viewMatrix * vec4(slope.x, 0.0, slope.y, 0.0)).xyz);`,
      );
  };
  material.customProgramCacheKey = () => 'twistopia-water';
  return material;
}

/** Hills, lakes, cuttings and tunnels. */
export class Terrain extends Group {
  readonly #grass: Material;
  readonly #stone: MeshStandardMaterial;
  readonly #water = waterMaterial();
  #version: number | undefined;
  #isPlain = false;
  #plots: Plots | undefined;

  constructor(grass: Material, stone: MeshStandardMaterial) {
    super();
    this.#grass = grass;
    this.#stone = stone;
    this.#stone.side = DoubleSide;
    this.#stone.vertexColors = true;
  }

  /** `seconds` moves the ripples on. It is 0 for a Player who asked for less motion. */
  update(ground: Ground | undefined, plots: Plots, version: number, seconds: number): void {
    ripples.uTime.value += seconds;
    if (!ground || version === this.#version) return;
    this.#version = version;
    const isPlain = Object.keys(ground.land).length === 0 && ground.digs.size === 0;
    if (isPlain && this.#isPlain && plots === this.#plots) return;
    this.#isPlain = isPlain;
    this.#plots = plots;
    this.#clear();
    this.#build(ground, plots, isPlain);
  }

  override dispose(): void {
    this.#clear();
    this.#water.dispose();
  }

  #clear(): void {
    for (const child of [...this.children]) {
      (child as Mesh).geometry.dispose();
      this.remove(child);
    }
  }

  #build(ground: Ground, plots: Plots, isPlain: boolean): void {
    const surface = new Surface();
    const stones = new Stonework();
    const shapes = new Map(
      plots.flatMap(tilesOf).map((key) => [key, isPlain ? FLAT : ground.shape(key)]),
    );
    shapes.forEach((shape, key) => {
      const bank = landLevelOf(ground.land, key) * LEVEL_HEIGHT;
      const soilBelow = ground.isCutting(key)
        ? Infinity
        : ground.isWet(key)
          ? bank - 0.1
          : -Infinity;
      surface.tile(key, shape, soilBelow);
      if (isPlain) return;
      const tunnel = tunnelOf(ground.digs.get(key));
      if (tunnel) {
        stones.slab(key, tunnel.floor);
        stones.slab(key, tunnel.ceiling, 0.35);
      }
      for (const direction of [NORTH, EAST, SOUTH, WEST]) {
        const next = tileKey(beside(tileOf(key), direction));
        const isInside = shapes.has(next);
        // Each side is shared, so only one of its two tiles draws the wall.
        if (isInside && (direction === NORTH || direction === WEST)) continue;
        const other = isInside ? next : undefined;
        const beyond = other === undefined ? FLAT : (shapes.get(other) as TileShape);
        wallBetween(
          stones,
          sideOf(key, direction),
          shape.edges[direction] as Profile,
          beyond.edges[(direction + 2) & 3] as Profile,
          tunnel,
          other === undefined ? undefined : tunnelOf(ground.digs.get(other)),
        );
      }
    });
    const add = (geometry: BufferGeometry | undefined, material: Material, casts: boolean) => {
      if (!geometry) return;
      const mesh = new Mesh(geometry, material);
      mesh.receiveShadow = true;
      mesh.castShadow = casts;
      this.add(mesh);
    };
    add(surface.build(), this.#grass, !isPlain);
    add(stones.build(), this.#stone, true);
    add(water(ground), this.#water, false);
  }
}
