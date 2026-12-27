import names from 'virtual:hashed-files';

/** Where to download a model, a picture or a sound, such as `models/person.glb`. */
export const addressOf = (file: string): string =>
  `${import.meta.env.BASE_URL}${names[file] ?? file}`;
