import { findRenderer } from '../stores/graphics.ts';

/** What the game cannot run without, and this browser does not have, in words. */
export function findMissing(): string[] {
  const needs: readonly (readonly [name: string, has: boolean])[] = [
    ['WebGL 2, which draws the park', findRenderer() !== undefined],
    ['web workers, which run the park', typeof Worker === 'function'],
    [
      'IndexedDB, which saves your Blueprints and earlier months',
      typeof indexedDB === 'object' && indexedDB !== null,
    ],
    ['WebAssembly, which unpacks the models', typeof WebAssembly === 'object'],
    ['dialogs', typeof HTMLDialogElement === 'function'],
    // Browsers only give this to pages that came over a safe connection.
    ['a secure connection (https)', typeof crypto.randomUUID === 'function'],
  ];
  return needs.filter(([, has]) => !has).map(([name]) => name);
}
