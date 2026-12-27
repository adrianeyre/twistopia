/** The surfaces that every model is made from. `materials.ts` says how each one looks. */
export const MATERIAL_NAMES = [
  /** Glossy fairground paint. */
  'gloss',
  /** Flat paint and plaster. */
  'matte',
  /** Bare or stained wood, with a grain. */
  'wood',
  /** Steel and iron. */
  'metal',
  /** Polished brass and gold leaf. */
  'gold',
  'cloth',
  'skin',
  'leaf',
  /** Light bulbs, which glow a little even by day. */
  'bulb',
  'glass',
  /** Water in a channel. It ripples, and runs in white streaks wherever it slopes. */
  'water',
  /** Shines in its own colour, for neon, crystals, ghosts, screens and lava. Brighter in the dark. */
  'glow',
  /** A looking-glass. Flat ones inside a building show a true reflection. */
  'mirror',
] as const;
export type MaterialName = (typeof MATERIAL_NAMES)[number];
