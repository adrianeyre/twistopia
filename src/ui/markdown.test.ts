import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { blocksOf, inlineOf } from './markdown.ts';

describe('the Markdown of the changelog', () => {
  it('reads what semantic-release writes', () => {
    const notes = [
      '## [1.1.0](https://example.com/compare) (2027-01-02)',
      '',
      '### Features',
      '',
      '* **ui:** add a footer ([abc](https://example.com/abc))',
      '* use `npm run check`',
    ].join('\n');
    expect(blocksOf(notes)).toEqual([
      {
        kind: 'heading',
        level: 2,
        words: [
          { kind: 'link', text: '1.1.0', to: 'https://example.com/compare' },
          { kind: 'text', text: ' (2027-01-02)' },
        ],
      },
      { kind: 'heading', level: 3, words: [{ kind: 'text', text: 'Features' }] },
      {
        kind: 'list',
        items: [
          [
            { kind: 'strong', text: 'ui:' },
            { kind: 'text', text: ' add a footer (' },
            { kind: 'link', text: 'abc', to: 'https://example.com/abc' },
            { kind: 'text', text: ')' },
          ],
          [
            { kind: 'text', text: 'use ' },
            { kind: 'code', text: 'npm run check' },
          ],
        ],
      },
    ]);
  });

  it('joins lines that belong together', () => {
    expect(blocksOf('One\ntwo.\n\n- three\n  four')).toEqual([
      { kind: 'paragraph', words: [{ kind: 'text', text: 'One two.' }] },
      { kind: 'list', items: [[{ kind: 'text', text: 'three four' }]] },
    ]);
  });

  it('makes links only of web addresses, and leaves HTML as words', () => {
    expect(inlineOf('[x](javascript:alert(1))').some(({ kind }) => kind === 'link')).toBe(false);
    expect(inlineOf('<img src=x>')).toEqual([{ kind: 'text', text: '<img src=x>' }]);
  });

  it('finds a release in the real changelog', () => {
    const blocks = blocksOf(readFileSync('CHANGELOG.md', 'utf8'));
    expect(blocks.some((block) => block.kind === 'heading' && block.level === 2)).toBe(true);
  });
});
