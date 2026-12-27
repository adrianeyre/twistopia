import { describe, expect, it } from 'vitest';
import { findRegisterProblems, isAssetFile } from './asset-register.ts';

const entry = {
  file: 'public/models/horse.glb',
  kind: 'model',
  title: 'Carousel horse',
  source: 'https://example.com/horse',
  author: 'A. Maker',
  licence: 'CC-BY-4.0',
  changes: 'Reduced the number of triangles',
};
const files = ['src/app/main.tsx', entry.file];

describe('asset licence register', () => {
  it('passes when every asset has a complete entry', () => {
    expect(findRegisterProblems({ assets: [entry] }, files)).toEqual([]);
  });

  it('reports an asset with no entry', () => {
    expect(findRegisterProblems({ assets: [] }, files)).toEqual([
      'public/models/horse.glb: has no entry in the register.',
    ]);
  });

  it('reports an entry with no file', () => {
    expect(findRegisterProblems({ assets: [entry] }, [])).toEqual([
      'public/models/horse.glb: has an entry, but there is no such file.',
    ]);
  });

  it.each(['CC-BY-NC-4.0', 'CC-BY-SA-4.0', 'Royalty free', 'cc0'])(
    'reports the forbidden licence %s',
    (licence) => {
      const problems = findRegisterProblems({ assets: [{ ...entry, licence }] }, files);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain(`licence "${licence}" is not allowed`);
    },
  );

  it.each(['title', 'source', 'author', 'licence', 'changes'])('requires %s', (field) => {
    const problems = findRegisterProblems({ assets: [{ ...entry, [field]: ' ' }] }, files);
    expect(problems).toContain(`public/models/horse.glb: "${field}" is missing.`);
  });

  it('accepts a link to written permission, and rejects anything else', () => {
    const withPermission = (permission: unknown) =>
      findRegisterProblems({ assets: [{ ...entry, permission }] }, files);
    expect(withPermission('https://example.com/contract.pdf')).toEqual([]);
    expect(withPermission('they said yes')).toHaveLength(1);
  });

  it('reports a repeated entry', () => {
    expect(findRegisterProblems({ assets: [entry, entry] }, files)).toEqual([
      'public/models/horse.glb: has more than one entry.',
    ]);
  });

  it('rejects a register of the wrong shape', () => {
    expect(findRegisterProblems([], files)).toHaveLength(1);
    expect(findRegisterProblems({ assets: ['horse'] }, [])).toHaveLength(1);
  });

  it('recognises models, textures, fonts, sounds and archives, whatever their case', () => {
    for (const file of ['a.GLB', 'b/c.ktx2', 'd.woff2', 'e.ogg', 'f.zip']) {
      expect(isAssetFile(file)).toBe(true);
    }
    for (const file of ['a.ts', 'b.md', 'png', 'register.json']) {
      expect(isAssetFile(file)).toBe(false);
    }
  });
});
