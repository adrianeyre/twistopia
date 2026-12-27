import { Group } from 'three';
import type { InstancedMesh } from 'three';
import type { Built } from '../../simulation/building/occupancy.ts';
import type { SeasonalEvent } from '../../simulation/seasons.ts';
import type { Vector } from '../../simulation/vector.ts';
import { Timbers } from '../track/timbers.ts';
import { dressingOf } from './dressing.ts';
import type { Garland, Ornament } from './dressing.ts';

/** Lights along the paths. They glow steadily, because nothing in the game may flash. */

const LOOKS: Readonly<
  Record<SeasonalEvent, { readonly post: string; readonly lights: readonly string[] }>
> = {
  halloween: { post: '#3a2b3f', lights: ['#ff8a1f', '#9b5de5', '#ff8a1f', '#7bd14b'] },
  christmas: { post: '#7a1f24', lights: ['#ff4b3e', '#ffd25a', '#49c46b', '#6fb7ff'] },
};
const HEIGHT = 2.55;
const SAG = 0.42;
const LIGHTS = 9;
const WIRE = '#2b2f36';

const NO_ORNAMENTS: readonly Ornament[] = [];

export class SeasonView extends Group {
  ornaments: readonly Ornament[] = NO_ORNAMENTS;
  #drawn: { event: SeasonalEvent | undefined; version: number } | undefined;

  update(event: SeasonalEvent | undefined, built: Built | undefined, version: number): void {
    if (this.#drawn?.event === event && this.#drawn?.version === version) return;
    this.#drawn = { event, version };
    this.#clear();
    this.ornaments = NO_ORNAMENTS;
    if (!event || !built) return;
    const { ornaments, garlands } = dressingOf(event, built);
    this.ornaments = ornaments;
    if (garlands.length > 0) this.add(...hang(garlands, LOOKS[event]));
  }

  free(): void {
    this.#clear();
  }

  #clear(): void {
    for (const child of [...this.children] as InstancedMesh[]) {
      child.geometry.dispose();
      child.dispose();
      this.remove(child);
    }
  }
}

function hang(
  garlands: readonly Garland[],
  { post, lights }: (typeof LOOKS)[SeasonalEvent],
): InstancedMesh[] {
  const [posts, wires, bulbs] = [new Timbers(), new Timbers('round', 0), new Timbers('round', 0)];
  const standing = new Set<string>();
  for (const { from, to } of garlands) {
    for (const foot of [from, to]) {
      // Garlands that meet share a post.
      const name = `${foot.x.toFixed(1)} ${foot.z.toFixed(1)}`;
      if (standing.has(name)) continue;
      standing.add(name);
      posts.bar(foot, { ...foot, y: foot.y + HEIGHT + 0.12 }, 0.09, 0.09, post);
    }
    const at = (share: number): Vector => ({
      x: from.x + (to.x - from.x) * share,
      y: from.y + HEIGHT - Math.sin(share * Math.PI) * SAG,
      z: from.z + (to.z - from.z) * share,
    });
    const pieces = 6;
    for (let piece = 0; piece < pieces; piece++) {
      wires.bar(at(piece / pieces), at((piece + 1) / pieces), 0.022, 0.022, WIRE);
    }
    for (let light = 0; light < LIGHTS; light++) {
      const place = at((light + 0.5) / LIGHTS);
      bulbs.bar(
        { ...place, y: place.y - 0.15 },
        { ...place, y: place.y - 0.02 },
        0.085,
        0.085,
        lights[light % lights.length] as string,
      );
    }
  }
  return [posts.build('wood'), wires.build('matte'), bulbs.build('glow')];
}
