import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import credits from 'virtual:credits';
import { creditsFor, readRegister } from '../../scripts/credits.ts';
import type { AssetCredit } from '../../scripts/credits.ts';
import { CreditsList } from './CreditsList.tsx';

const show = (assets: readonly AssetCredit[]) =>
  renderToStaticMarkup(createElement(CreditsList, { ...credits, assets }));

/** What CC BY asks for: a title, an author, both links, and what has been changed. */
function expectCredit(html: string, { title, author, source, licence, changes }: AssetCredit) {
  const version = licence.replace('CC-BY-', '');
  for (const part of [
    ...[title, author, `href="${source}"`, changes],
    `https://creativecommons.org/licenses/by/${version}/`,
  ]) {
    expect(html).toContain(part);
  }
}

describe('the credits screen', () => {
  it('names every asset that is under CC BY', () => {
    const html = show(credits.assets);
    for (const asset of readRegister().filter(({ licence }) => licence.startsWith('CC-BY'))) {
      expectCredit(html, asset);
    }
  });

  it('would name a new one, wherever its file is kept', () => {
    const added: AssetCredit = {
      file: 'docs/a-borrowed-picture.png',
      kind: 'texture',
      title: 'Test Carousel',
      source: 'https://example.org/carousel',
      author: 'Sam Example',
      licence: 'CC-BY-4.0',
      changes: 'Made smaller',
    };
    expectCredit(show(creditsFor([...readRegister(), added])), added);
  });

  it('names everything that is in the game', () => {
    const html = show(credits.assets);
    const played = readRegister().filter(({ file }) => file.startsWith('public/'));
    expect(played.length).toBeGreaterThan(0);
    for (const { title } of played) {
      expect(html).toContain(title.replaceAll('&', '&amp;').replaceAll("'", '&#x27;'));
    }
  });

  it('passes on the licence of every library', () => {
    const names = credits.libraries.map(({ name }) => name);
    for (const name of ['react', 'react-dom', 'three', '@react-three/fiber', 'zustand', 'zod']) {
      expect(names).toContain(name);
    }
    for (const { name, licence, source } of credits.libraries) {
      expect(`${name}: ${licence}`).toMatch(/: (MIT|ISC|BSD-[23]-Clause|Apache-2\.0|0BSD)$/);
      expect(source).toMatch(/^https:\/\//);
    }
  });
});
