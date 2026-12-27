import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
} from 'three';
import { landHeight } from '../../simulation/building/land.ts';
import type { Land } from '../../simulation/building/land.ts';
import type { Zones } from '../../simulation/building/zones.ts';
import { themeOf } from '../../simulation/content/catalogue.ts';
import {
  DIRECTIONS,
  TILE,
  beside,
  isInPark,
  tileKey,
  tileMiddle,
  tileOf,
} from '../../simulation/grid.ts';
import { empty, nameSign, signOf } from './signs.ts';

/** How wide the line round a zone is, in metres. */
const WIDTH = 0.3;
/** Just clear of paths and their kerbs. */
const ABOVE = 0.14;

/** Shapes made of flat pieces that follow the ground. */
class Sheet {
  readonly #positions: number[] = [];
  readonly #colours: number[] = [];
  readonly #land: Land;

  constructor(land: Land) {
    this.#land = land;
  }

  /** Four corners, in order round the piece. */
  add(corners: readonly (readonly [number, number])[], colour: Color, above: number): void {
    for (const index of [0, 1, 2, 0, 2, 3]) {
      const [x, z] = corners[index] as readonly [number, number];
      this.#positions.push(x, landHeight(this.#land, x, z) + above, z);
      this.#colours.push(colour.r, colour.g, colour.b);
    }
  }

  build(material: MeshBasicMaterial): Mesh {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.#positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.#colours, 3));
    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = 1;
    return mesh;
  }
}

const flat = (opacity: number) =>
  new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
const WHITE = new Color('#ffffff');

/** Shows where the zones are in build view: a dashed line round each, and names while marking. */
export class ZoneMarks extends Group {
  readonly #line = flat(0.95);
  readonly #fill = flat(0.24);
  #drawn: { zones: Zones; land: Land; isMarking: boolean } | undefined;

  update(zones: Zones, land: Land, isMarking: boolean): void {
    const drawn = this.#drawn;
    if (drawn?.zones === zones && drawn.land === land && drawn.isMarking === isMarking) return;
    this.#drawn = { zones, land, isMarking };
    empty(this);
    const keys = Object.keys(zones).map(Number);
    if (keys.length === 0) return;
    const [edges, fills] = [new Sheet(land), new Sheet(land)];
    for (const key of keys) {
      const tile = tileOf(key);
      const { x, z } = tileMiddle(tile);
      const colour = new Color(themeOf(zones[key])?.colour);
      const half = TILE / 2;
      const inset = 0.02;
      if (isMarking) {
        // In quarters, because slopes bend at the middle of a tile.
        for (const [dx, dz] of [
          [-half, -half],
          [0, -half],
          [-half, 0],
          [0, 0],
        ] as const) {
          const [left, top] = [x + dx, z + dz];
          fills.add(
            [
              [left, top],
              [left, top + half],
              [left + half, top + half],
              [left + half, top],
            ],
            colour,
            ABOVE - 0.03,
          );
        }
      }
      DIRECTIONS.forEach((side, direction) => {
        const next = beside(tile, direction);
        if (isInPark(next) && zones[tileKey(next)] === zones[key]) return;
        // Dashes of the theme's colour and white, which show up on any kind of ground.
        const DASHES = 6;
        for (let dash = 0; dash < DASHES; dash++) {
          const [from, to] = [dash, dash + 1].map((end) => (end / DASHES - 0.5) * TILE) as [
            number,
            number,
          ];
          const at = (along: number, out: number): readonly [number, number] => [
            x + side.x * out + side.z * along,
            z + side.z * out + side.x * along,
          ];
          const outer = half - inset;
          edges.add(
            [at(from, outer), at(to, outer), at(to, outer - WIDTH), at(from, outer - WIDTH)],
            dash % 3 === 2 ? WHITE : colour,
            ABOVE,
          );
        }
      });
    }
    this.add(edges.build(this.#line));
    if (!isMarking) return;
    this.add(fills.build(this.#fill));
    for (const { theme, key } of areasOf(zones)) {
      const look = themeOf(theme);
      if (!look) continue;
      const { x, z } = tileMiddle(tileOf(key));
      const sign = signOf(nameSign(look.name, look.colour), 0.15);
      sign.position.set(x, landHeight(land, x, z) + 2.5, z);
      this.add(sign);
    }
  }

  free(): void {
    empty(this);
    this.#line.dispose();
    this.#fill.dispose();
  }
}

/** One tile near the middle of each separate area. */
function areasOf(zones: Zones): { theme: string; key: number }[] {
  const seen = new Set<number>();
  return Object.entries(zones).flatMap(([name, theme]) => {
    if (seen.has(Number(name))) return [];
    seen.add(Number(name));
    const area = [Number(name)];
    for (const key of area) {
      DIRECTIONS.forEach((_, direction) => {
        const next = beside(tileOf(key), direction);
        const other = tileKey(next);
        if (!isInPark(next) || seen.has(other) || zones[other] !== theme) return;
        seen.add(other);
        area.push(other);
      });
    }
    const tiles = area.map(tileOf);
    const middle = {
      x: tiles.reduce((sum, { x }) => sum + x, 0) / tiles.length,
      z: tiles.reduce((sum, { z }) => sum + z, 0) / tiles.length,
    };
    const away = (key: number) => Math.hypot(tileOf(key).x - middle.x, tileOf(key).z - middle.z);
    return [{ theme, key: area.reduce((best, key) => (away(key) < away(best) ? key : best)) }];
  });
}
