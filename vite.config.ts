import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { readCredits } from './scripts/credits.ts';
import { hashedFiles } from './scripts/hashed-files.ts';
import { seo } from './scripts/seo.ts';

/**
 * GitHub Pages cannot send response headers, so the production page carries its own policy.
 * It blocks every third-party request, which keeps requirement N9 true by construction.
 * The dev server is left out because hot reloading needs inline scripts.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // Compressed models are unpacked by a small WebAssembly program. This allows nothing else.
  "script-src 'self' 'wasm-unsafe-eval'",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
].join('; ');

function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
    ],
  };
}

/** Gives the credits screen the licence register, and the libraries that the game is built with. */
function credits(): Plugin {
  const name = 'virtual:credits';
  return {
    name: 'credits',
    resolveId: (id) => (id === name ? `\0${name}` : undefined),
    load(id) {
      if (id !== `\0${name}`) return undefined;
      this.addWatchFile(resolve('assets/register.json'));
      return `export default ${JSON.stringify(readCredits())}`;
    },
  };
}

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

export default defineConfig({
  // The game has a web address of its own, https://twistopia.adrianeyre.co.uk, and not a folder.
  base: '/',
  plugins: [react(), contentSecurityPolicy(), credits(), hashedFiles(), seo(version)],
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { port: 3240, strictPort: true },
  preview: { port: 3241, strictPort: true },
  build: {
    chunkSizeWarningLimit: 1800,
    // The game, and the page that shows one model at a time.
    rolldownOptions: { input: ['index.html', 'viewer.html'] },
  },
  test: {
    // Some tests run the park for many in-game days.
    testTimeout: 60_000,
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'tests/tooling/**/*.test.ts'],
  },
});
