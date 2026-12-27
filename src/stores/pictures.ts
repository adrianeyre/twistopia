import type { CoasterDesign } from '../simulation/building/objects.ts';

/** Takes a photograph of a design, and returns the address of the picture. */
type Photographer = (design: CoasterDesign) => Promise<string>;

/** Enough for a long list. Each is a small file that stays in memory. */
const MOST_KEPT = 60;

let photographer: Photographer | undefined;
const taken = new Map<string, Promise<string>>();

/** The page gives the menus somebody who can draw, because the menus know nothing about 3D. */
export const setPhotographer = (next: Photographer): void => {
  photographer = next;
};

/**
 * A picture of a design that only this Player has. It is taken once, however often the menu opens.
 * It fails if this browser cannot draw it.
 */
export function photograph(design: CoasterDesign): Promise<string> {
  if (!photographer) return Promise.reject(new Error('Nobody can take a photograph.'));
  // A new name does not change how a Coaster looks.
  const key = JSON.stringify([design.style, design.theme, design.pieces]);
  let picture = taken.get(key);
  if (!picture) {
    picture = photographer(design);
    taken.set(key, picture);
    picture.catch(() => taken.delete(key));
    const [oldest] = taken.keys();
    if (taken.size > MOST_KEPT && oldest !== undefined) {
      void taken.get(oldest)?.then(URL.revokeObjectURL, () => undefined);
      taken.delete(oldest);
    }
  }
  return picture;
}
