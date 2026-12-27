import { coasterThemeOf, trackOf } from '../building/objects.ts';
import type { PlacedCoaster } from '../building/objects.ts';
import type { Scene } from '../content/schema.ts';
import { LEVEL_HEIGHT, TILE, isInPark, tileAt, tileKey } from '../grid.ts';
import type { Volume } from '../building/ground.ts';
import type { Vector } from '../vector.ts';
import { styleOf } from './styles.ts';
import type { CoasterStyleName } from './styles.ts';
import type { Stretch, TrackFrame } from './track.ts';

/** Tunnels, and models that the train goes through or past. Each belongs to a piece of track. */

export interface PlacedScene {
  readonly scene: Scene;
  /** The stretch of track that it belongs to. */
  readonly stretch: Stretch;
  /** The middle of its base, at the height that the station stands on. */
  readonly position: Vector;
  /** Flat unit vectors along the track, and to the right of it. */
  readonly forward: { readonly x: number; readonly z: number };
  readonly right: { readonly x: number; readonly z: number };
}

/** The inside of a tunnel, measured from the rails. It leaves room for riders with raised arms. */
export const TUNNEL = { halfWidth: 1.75, above: 2.9, below: 0.75, thick: 0.75 } as const;
export type TunnelRoom = Readonly<Record<keyof typeof TUNNEL, number>>;

/** The same tunnel, moved down for a train that hangs under its rails. */
const HANGING_TUNNEL: TunnelRoom = { ...TUNNEL, above: 1.3, below: 2.35 };
export const tunnelOf = (style: CoasterStyleName): TunnelRoom =>
  styleOf(style).build.hangs ? HANGING_TUNNEL : TUNNEL;

const known = new WeakMap<PlacedCoaster, readonly PlacedScene[]>();

export function scenesOf(coaster: PlacedCoaster): readonly PlacedScene[] {
  let placed = known.get(coaster);
  if (placed) return placed;
  const { scenes } = coasterThemeOf(coaster);
  const { frames, distances, pieces } = trackOf(coaster);
  placed = coaster.pieces.flatMap(({ scene: name }, index): PlacedScene[] => {
    const scene = name === undefined ? undefined : scenes[name];
    const stretch = pieces[index];
    if (!scene || !stretch) return [];
    const middle = (stretch.from + stretch.to) / 2;
    const frame = frames[distances.findIndex((distance) => distance >= middle)] as TrackFrame;
    const size = Math.hypot(frame.forward.x, frame.forward.z) || 1;
    const forward = { x: frame.forward.x / size, z: frame.forward.z / size };
    const right = { x: -forward.z, z: forward.x };
    const across = scene.kind === 'model' ? scene.across : 0;
    const position = {
      x: frame.position.x + right.x * across,
      y: coaster.level * LEVEL_HEIGHT,
      z: frame.position.z + right.z * across,
    };
    return [{ scene, stretch, position, forward, right }];
  });
  known.set(coaster, placed);
  return placed;
}

/** Points spread evenly over the ground that a model stands on, right up to its edges. */
export function spreadOver(
  { position, forward, right }: PlacedScene,
  width: number,
  length: number,
  gap: number,
): { x: number; z: number }[] {
  const [columns, rows] = [Math.ceil(width / gap), Math.ceil(length / gap)];
  return Array.from({ length: (columns + 1) * (rows + 1) }, (_, index) => {
    const a = ((index % (columns + 1)) / columns - 0.5) * width;
    const b = (Math.floor(index / (columns + 1)) / rows - 0.5) * length;
    return {
      x: position.x + right.x * a + forward.x * b,
      z: position.z + right.z * a + forward.z * b,
    };
  });
}

const keyAt = (x: number, z: number): number => {
  const tile = tileAt(x, z);
  return isInPark(tile) ? tileKey(tile) : -1;
};

/** The tiles that models stand on beside the track, or -1 for any outside the park. */
export const sceneTiles = (coaster: PlacedCoaster): Set<number> =>
  new Set(
    scenesOf(coaster).flatMap((placed) =>
      placed.scene.kind === 'model'
        ? spreadOver(placed, placed.scene.width - 0.2, placed.scene.length - 0.2, TILE * 0.9).map(
            ({ x, z }) => keyAt(x, z),
          )
        : [],
    ),
  );

/** The space that scenes take up. Nothing else can be built there. */
export function sceneVolumes(coaster: PlacedCoaster): Volume[] {
  const { frames, distances } = trackOf(coaster);
  return scenesOf(coaster).flatMap((placed): Volume[] => {
    const { scene, stretch } = placed;
    if (scene.kind === 'model') {
      const { width, length, height } = scene;
      const { y } = placed.position;
      const tiles = spreadOver(placed, width - 0.2, length - 0.2, TILE * 0.9);
      return [...new Set(tiles.map(({ x, z }) => keyAt(x, z)))].map((key) => ({
        key,
        bottom: y - 0.35,
        top: y + height,
      }));
    }
    const room = tunnelOf(coaster.style);
    const reach = room.halfWidth + room.thick;
    return frames.flatMap(({ position: { x, y, z }, right }, index) => {
      const distance = distances[index] ?? 0;
      if (index % 8 !== 0 || distance < stretch.from || distance > stretch.to) return [];
      return [-reach, 0, reach].map((side) => ({
        key: keyAt(x + right.x * side, z + right.z * side),
        bottom: y - room.below,
        top: y + room.above + room.thick,
      }));
    });
  });
}
