import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIRST_FILES, firstDownload, linksIn } from './download-size.ts';

describe('the first download', () => {
  it('follows scripts, styles and the worker, but nothing that is fetched later', () => {
    const page =
      '<script type="module" crossorigin src="/assets/index-A.js"></script>' +
      '<link rel="stylesheet" crossorigin href="/assets/styles-B.css">';
    expect(linksIn(page)).toEqual(['assets/index-A.js', 'assets/styles-B.css']);
    const script =
      'import{a}from"./styles-C.js";import"./other-D.js";' +
      'new Worker(new URL(`/assets/simulation.worker-E.js`,import.meta.url));' +
      'const later=()=>import(`./credits-F.js`);';
    expect(linksIn(script).sort()).toEqual([
      'assets/other-D.js',
      'assets/simulation.worker-E.js',
      'assets/styles-C.js',
    ]);
  });

  it('adds up everything that is reached', () => {
    const folder = mkdtempSync(join(tmpdir(), 'download-'));
    const write = (file: string, text: string) => {
      mkdirSync(dirname(join(folder, file)), { recursive: true });
      writeFileSync(join(folder, file), text);
    };
    // As the build names them.
    for (const file of FIRST_FILES) {
      write(file.replace(/^((?:models|pictures|sounds)\/.+)(\.\w+)$/, '$1-0123abcd$2'), 'x');
    }
    write('index.html', '<script src="/assets/index-A.js"></script>');
    write('assets/index-A.js', 'import"./far-B.js"');
    write('assets/far-B.js', 'y'.repeat(500));
    write('assets/unused-C.js', 'z'.repeat(9000));
    const parts = firstDownload(folder);
    expect(parts[0]).toEqual({ file: 'assets/far-B.js', bytes: 500 });
    expect(parts.map(({ file }) => file)).not.toContain('assets/unused-C.js');
    expect(parts).toHaveLength(FIRST_FILES.length + 3);
  });
});
