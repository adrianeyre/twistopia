import type { AimGameName } from './aiming.ts';

/** Every mini-game that keeps a best score. */
export type GameName = AimGameName | 'dodgems';
export const GAME_NAMES: readonly GameName[] = ['hook-a-duck', 'shooting-gallery', 'dodgems'];

/** The game to play at a Stall, or undefined for one that only gives prizes. */
export const gameAt = (definition: string): AimGameName | undefined =>
  definition === 'hook-a-duck' || definition === 'shooting-gallery' ? definition : undefined;
