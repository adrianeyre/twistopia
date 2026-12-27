import { create } from 'zustand';

/** The pictures of the last ride. They stay on this page until the Player saves or leaves them. */

export interface Picture {
  readonly id: number;
  /** An address inside the browser. Nothing is ever sent anywhere. */
  readonly url: string;
  /** The name of its file once it is saved. */
  readonly file: string;
  /** Says what it shows, for screen readers. */
  readonly alt: string;
}

interface PicturesState {
  /** The Ride that they were taken on. */
  readonly ride: string | undefined;
  readonly pictures: readonly Picture[];
  /** True once the ride is over, which is when they are shown. */
  readonly isReady: boolean;
}

const NONE: PicturesState = { ride: undefined, pictures: [], isReady: false };
let count = 0;

export const usePictures = create<PicturesState>()(() => NONE);

/** Lets go of every picture, and of the memory that they take. */
export function clearPictures(): void {
  for (const { url } of usePictures.getState().pictures) URL.revokeObjectURL(url);
  usePictures.setState(NONE);
}

export function addPicture(ride: string, picture: Blob, file: string, alt: string): void {
  const { pictures } = usePictures.getState();
  const added = { id: ++count, url: URL.createObjectURL(picture), file, alt };
  usePictures.setState({ ride, pictures: [...pictures, added], isReady: false });
}

export const showPictures = (): void => {
  if (usePictures.getState().pictures.length > 0) usePictures.setState({ isReady: true });
};

/** Puts a file in the Player's downloads. */
export function saveToDevice(url: string, file: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = file;
  link.click();
}

/** Letters and numbers only, because every system accepts those in the name of a file. */
export const pictureName = (...words: readonly string[]): string =>
  `${words
    .join(' ')
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .toLowerCase()}.png`;
