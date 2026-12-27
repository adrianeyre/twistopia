import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { everySubject, pictureName } from './pictures.ts';

describe('the pictures in the menus', () => {
  it('has one of everything, and none left over', () => {
    const wanted = everySubject().map((subject) => `${pictureName(subject)}.webp`);
    expect(new Set(wanted).size).toBe(wanted.length);
    // `pnpm run pictures` takes any that are missing. Delete any that nothing needs.
    expect(readdirSync('public/pictures').sort()).toEqual(wanted.sort());
  });
});
