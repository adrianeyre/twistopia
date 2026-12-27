import { everySubject, pictureName } from '../pictures.ts';
import { Studio } from '../rendering/studio/studio.ts';

/**
 * A page for `pnpm run pictures`, which opens it in a browser and asks for one picture at a time.
 * It is not part of the game that Players get.
 */
declare global {
  interface Window {
    studio?: {
      readonly names: readonly string[];
      /** Returns a WebP file, as a data address. */
      photograph(name: string): Promise<string>;
    };
  }
}

const QUALITY = 0.86;
const subjects = new Map(everySubject().map((subject) => [pictureName(subject) ?? '', subject]));
const studio = new Studio();
window.studio = {
  names: [...subjects.keys()],
  photograph: async (name) => {
    const subject = subjects.get(name);
    if (!subject) throw new Error(`There is no picture called ${name}.`);
    return (await studio.photograph(subject)).toDataURL('image/webp', QUALITY);
  },
};
