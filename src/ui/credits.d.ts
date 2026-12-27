/** Made while the game is built, by the `credits` plugin in `vite.config.ts`. */
declare module 'virtual:credits' {
  const credits: import('../../scripts/credits.ts').Credits;
  export default credits;
}
