import { create } from 'zustand';
import type { CoasterDesign } from '../simulation/building/objects.ts';
import {
  deleteBlueprint,
  listBlueprints,
  renameBlueprint,
  saveBlueprint,
} from '../storage/blueprints.ts';
import type { SavedBlueprint } from '../storage/blueprints.ts';
import { tell } from './game.ts';

/** The Player's own Blueprints, as the build menu shows them. */
export const useBlueprints = create<{ readonly saved: readonly SavedBlueprint[] }>()(() => ({
  saved: [],
}));

/** Does something to the saved Blueprints, then reads them again. Returns true if it worked. */
async function change(work: () => Promise<void>): Promise<boolean> {
  try {
    await work();
    useBlueprints.setState({ saved: await listBlueprints() });
    return true;
  } catch (error) {
    tell(error instanceof Error ? error.message : String(error));
    return false;
  }
}

export const readBlueprints = () => change(() => Promise.resolve());

export const keepBlueprint = (design: CoasterDesign) =>
  change(() => saveBlueprint({ id: crypto.randomUUID(), savedAt: Date.now(), design }));

export const changeBlueprintName = (blueprint: SavedBlueprint, name: string) =>
  change(() => renameBlueprint(blueprint, name));

export const dropBlueprint = ({ id }: SavedBlueprint) => change(() => deleteBlueprint(id));
