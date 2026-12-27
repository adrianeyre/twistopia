import { Group, Mesh } from 'three';
import type { InstancedMesh, Matrix4 } from 'three';
import { coasterThemeOf } from '../../simulation/building/objects.ts';
import type { PlacedCoaster } from '../../simulation/building/objects.ts';
import type { Ground } from '../../simulation/building/ground.ts';
import { risesOf, shedOf, wallsOf } from '../../simulation/coaster/shed.ts';
import type { Shed } from '../../simulation/coaster/shed.ts';
import { TILE, tileMiddle, tileOf } from '../../simulation/grid.ts';
import type { MaterialName } from '../material-names.ts';
import { materialFor } from '../models/materials.ts';
import { MOUTH, mannerOf } from './shed-outside.ts';
import type { ShedLook } from './shed-outside.ts';
import { bulbsAlong } from './shed-outside.ts';
import { inside, underfoot, overhead } from './shed-inside.ts';
import { DEEPEST, fromEdge, roofOf } from './shed-roof.ts';
import { runsOf, sheathe } from './shed-walls.ts';
import type { Run, Stuff } from './shed-walls.ts';
import { Timbers } from './timbers.ts';

/**
 * The building over an indoor Coaster. What it is like from outside is in `shed-outside.ts`, and
 * what shines in the dark inside it is in `shed-inside.ts`.
 */

/** For a Coaster that the Player has given the look of one that has no building. */
const PLAIN: ShedLook = {
  walls: '#3b4254',
  trim: '#8f9bb3',
  roof: '#2a3040',
  inside: 'stars',
  lights: ['#dfe8ff', '#9fc0ff'],
  brightness: 0.14,
};

/** Room round the model on the roof, in metres. */
const CROWN_ROOM = 8.5;

export interface ShedView extends Group {
  free(): void;
}

export const shedLookOf = (coaster: PlacedCoaster): ShedLook =>
  coasterThemeOf(coaster).shed ?? PLAIN;

export function shedView(coaster: PlacedCoaster, ground: Ground): ShedView | undefined {
  const shed = shedOf(coaster);
  if (!shed) return undefined;
  const look = shedLookOf(coaster);
  const manner = mannerOf(look);
  const stuff: Stuff = {
    walls: new Timbers('square', 0.05),
    trims: new Timbers('square', 0.04),
    columns: new Timbers('round', 0.04),
    balls: new Timbers('ball', 0.03),
    ice: new Timbers('spike', 0.12),
    glows: new Timbers('square', 0),
    globes: new Timbers('ball', 0),
    discs: new Timbers('round', 0),
    sparks: new Timbers('spark', 0.2),
    spikes: new Timbers('spike', 0.3),
    bulbs: new Timbers('ball', 0),
  };
  const sides = wallsOf(coaster);
  const outer = runsOf(sides, ground, shed);
  const high = runsOf(risesOf(coaster), ground, shed);
  for (const run of [...outer, ...high]) {
    sheathe(stuff, run, look.walls);
    manner.wall(run, look, stuff);
    inside(run, look, stuff);
  }
  for (const side of sides) {
    const [run] = runsOf([{ ...side, rails: undefined }], ground, shed);
    if (side.rails === undefined || !run) continue;
    // Solid above and below the gap that the train goes through.
    sheathe(stuff, { ...run, top: Math.max(run.bottom, side.rails - MOUTH.below) }, look.walls);
    sheathe(stuff, { ...run, bottom: Math.min(run.top, side.rails + MOUTH.above) }, look.walls);
    manner.mouth(run, side.rails, look, stuff);
    edge(run, look, stuff);
  }
  const crown = look.crown === undefined ? undefined : highPlace(shed);
  for (const [key, top] of shed.tops) {
    overhead(key, top, look, stuff);
    underfoot(key, look, ground, stuff);
    const tile = tileOf(key);
    const { x, z } = tileMiddle(tile);
    // Scattered evenly, but never in rows.
    if ((tile.x * 5 + tile.z * 7) % 19 !== 0 || fromEdge(shed, key, x, z) < DEEPEST - 1) continue;
    if (crown && Math.hypot(x - crown.x, z - crown.z) < CROWN_ROOM) continue;
    const y = top + manner.shape(look).rise(DEEPEST, x, z);
    manner.topping({ x, y, z }, key, look, stuff);
  }

  const view = new Group();
  const owned: (Mesh | InstancedMesh)[] = [];
  const draw = (mesh: Mesh | InstancedMesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    owned.push(mesh);
    view.add(mesh);
  };
  draw(new Mesh(roofOf(shed, manner.shape(look)), materialFor(manner.roof, false)));
  const surfaces: Readonly<Record<keyof Stuff, MaterialName>> = {
    walls: 'matte',
    trims: manner.trims,
    columns: manner.trims,
    balls: manner.balls,
    ice: 'gloss',
    glows: 'glow',
    globes: 'glow',
    discs: 'glow',
    sparks: 'glow',
    spikes: 'glow',
    bulbs: 'bulb',
  };
  for (const [name, material] of Object.entries(surfaces) as [keyof Stuff, MaterialName][]) {
    if (stuff[name].count > 0) draw(stuff[name].build(material));
  }
  return Object.assign(view, {
    free() {
      for (const mesh of owned) {
        mesh.geometry.dispose();
        if ('isInstancedMesh' in mesh) (mesh as InstancedMesh).dispose();
      }
    },
  });
}

/** The edge of the roof over a gap, where no wall runs along to bring its own. */
function edge(run: Run, look: ShedLook, stuff: Stuff): void {
  const { at, long, top, out } = run;
  stuff.trims.bar(at(0, top + 0.22, 0.2), at(long, top + 0.22, 0.2), 0.5, 0.44, look.trim, out);
  bulbsAlong(stuff, run, top + 0.22, 0.5, 1, look.lights[0] as string);
}

/** The place on the highest part of the roof that is furthest from its edges. */
function highPlace(shed: Shed): { x: number; y: number; z: number } {
  const highest = [...shed.tops]
    .filter(([, top]) => top > shed.top - 0.01)
    .map(([key]) => ({ key, ...tileMiddle(tileOf(key)) }));
  const mean = (axis: 'x' | 'z') =>
    highest.reduce((sum, middle) => sum + middle[axis], 0) / highest.length;
  const [x, z] = [mean('x'), mean('z')];
  const badness = (place: (typeof highest)[number]) =>
    Math.hypot(place.x - x, place.z - z) / TILE - fromEdge(shed, place.key, place.x, place.z) * 4;
  const best = highest.reduce((a, b) => (badness(b) < badness(a) - 1e-6 ? b : a));
  return { x: best.x, y: shed.top, z: best.z };
}

/** Where a model stands on the roof: on its highest part, facing the same way as the station. */
export function crownPlace(
  coaster: PlacedCoaster,
  turn: number,
  out: Matrix4,
): Matrix4 | undefined {
  const shed = shedOf(coaster);
  if (!shed) return undefined;
  const { x, y, z } = highPlace(shed);
  const rise = mannerOf(shedLookOf(coaster)).shape(shedLookOf(coaster)).rise(DEEPEST, x, z);
  return out.makeRotationY(turn).setPosition(x, y + rise - 0.1, z);
}
