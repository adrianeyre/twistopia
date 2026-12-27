import type { Studio } from '../rendering/studio/studio.ts';
import { setPhotographer } from '../stores/pictures.ts';

/** A studio needs a graphics context of its own, so it is given back after this long unused. */
const IDLE_MILLISECONDS = 4_000;

let studio: Promise<Studio> | undefined;
let idle: ReturnType<typeof setTimeout> | undefined;
/** One picture is taken at a time. */
let last: Promise<unknown> = Promise.resolve();

const openStudio = (): Promise<Studio> => {
  studio ??= import('../rendering/studio/studio.ts').then(({ Studio: Made }) => new Made());
  return studio;
};
const closeStudio = (): void => {
  void studio?.then((made) => made.dispose()).catch(() => undefined);
  studio = undefined;
};

/** Lets the menus show pictures of the Player's own Blueprints. */
export function offerPhotographs(): void {
  setPhotographer((design) => {
    const picture = last.then(async () => {
      clearTimeout(idle);
      try {
        const made = await openStudio();
        const canvas = await made.photograph({
          kind: 'place',
          item: { kind: 'saved-blueprint', design },
        });
        const file = await new Promise<Blob | null>((done) =>
          canvas.toBlob(done, 'image/webp', 0.86),
        );
        if (!file) throw new Error('The picture could not be saved.');
        return URL.createObjectURL(file);
      } finally {
        idle = setTimeout(closeStudio, IDLE_MILLISECONDS);
      }
    });
    last = picture.catch(() => undefined);
    return picture;
  });
}
