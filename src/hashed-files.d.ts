/** Made while the game is built, by `scripts/hashed-files.ts`. */
declare module 'virtual:hashed-files' {
  /** The built name of each model, picture and sound. Empty while developing. */
  const names: Readonly<Record<string, string>>;
  export default names;
}
