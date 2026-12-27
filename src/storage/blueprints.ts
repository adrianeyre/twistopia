import type { CoasterDesign } from '../simulation/building/objects.ts';
import { suitsStyle } from '../simulation/coaster/stations.ts';
import { COASTER_STYLES } from '../simulation/coaster/styles.ts';
import { BLUEPRINTS as SUPPLIED } from '../simulation/content/catalogue.ts';
import { BLUEPRINTS, StorageProblem, inStores } from './parks.ts';

/** Blueprints that the Player has saved. They belong to the Player, so every park can use them. */
export interface SavedBlueprint {
  readonly id: string;
  /** Milliseconds since 1970. */
  readonly savedAt: number;
  readonly design: CoasterDesign;
}

const LONGEST_NAME = 40;
/** Plenty for anybody, and it keeps the build menu quick. */
export const MOST_BLUEPRINTS = 100;

const isReadable = (saved: Partial<SavedBlueprint>): saved is SavedBlueprint => {
  const { design } = saved;
  return (
    typeof saved.id === 'string' &&
    typeof design?.name === 'string' &&
    Array.isArray(design.pieces) &&
    SUPPLIED.some(({ id }) => id === design.theme) &&
    Object.hasOwn(COASTER_STYLES, design.style) &&
    (design.station === undefined || suitsStyle(design.station, design.style))
  );
};

/** In order of their names. Any that this version of the game cannot read are left out. */
export async function listBlueprints(): Promise<SavedBlueprint[]> {
  const found = await inStores<Partial<SavedBlueprint>[]>([BLUEPRINTS], 'readonly', (all) =>
    all.objectStore(BLUEPRINTS).getAll(),
  );
  return (found ?? [])
    .filter(isReadable)
    .sort((a, b) => a.design.name.localeCompare(b.design.name) || a.savedAt - b.savedAt);
}

async function put(blueprint: SavedBlueprint): Promise<void> {
  await inStores([BLUEPRINTS], 'readwrite', (all) => all.objectStore(BLUEPRINTS).put(blueprint));
}

export async function saveBlueprint(blueprint: SavedBlueprint): Promise<void> {
  const others = (await listBlueprints()).filter(({ id }) => id !== blueprint.id);
  if (others.length >= MOST_BLUEPRINTS) {
    throw new StorageProblem(
      `You already have ${MOST_BLUEPRINTS} Blueprints. Delete one to make room.`,
    );
  }
  const name = blueprint.design.name.trim().slice(0, LONGEST_NAME);
  if (name === '') throw new StorageProblem('Enter a name.');
  await put({ ...blueprint, design: { ...blueprint.design, name } });
}

/** Coasters that were built from it keep the names that they have. */
export async function renameBlueprint(blueprint: SavedBlueprint, name: string): Promise<void> {
  await saveBlueprint({ ...blueprint, design: { ...blueprint.design, name } });
}

export async function deleteBlueprint(id: string): Promise<void> {
  await inStores([BLUEPRINTS], 'readwrite', (all) => all.objectStore(BLUEPRINTS).delete(id));
}
