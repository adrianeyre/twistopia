import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

/** Matches an import that goes through any of the named folders of `src/`. */
const folders = (...names) => `(^|/)(${names.join('|')})(/|$)`;

const CLOCK_MESSAGE =
  'The simulation must be repeatable (ADR 0003). Count fixed time steps instead of reading a clock.';
const PAGE_MESSAGE = 'The simulation must run without a browser page (ADR 0002).';

export default defineConfig(
  {
    ignores: [
      'dist',
      'coverage',
      'test-results',
      'playwright-report',
      '.impeccable',
      // Other working copies of this repository, which are checked where they are used.
      '.claude',
    ],
  },
  js.configs.recommended,
  tseslint.configs.strict,
  reactHooks.configs.flat['recommended-latest'],
  {
    // TypeScript already reports unknown names.
    rules: { 'no-undef': 'off' },
  },
  {
    files: ['src/simulation/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: folders(
                'app',
                'build',
                'explore',
                'rendering',
                'session',
                'storage',
                'stores',
                'ui',
                'viewer',
                'worker',
              ),
              message: 'Simulation code must not depend on rendering, UI or page code (ADR 0002).',
            },
            {
              regex: '^(three|react|react-dom|zustand|@react-three)(/|$)',
              message: 'Simulation code must stay plain TypeScript (ADR 0002).',
            },
          ],
        },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Use the seeded generator in random.ts, so runs can be repeated (ADR 0003).',
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: CLOCK_MESSAGE },
        { name: 'performance', message: CLOCK_MESSAGE },
        { name: 'setTimeout', message: CLOCK_MESSAGE },
        { name: 'setInterval', message: CLOCK_MESSAGE },
        { name: 'requestAnimationFrame', message: CLOCK_MESSAGE },
        { name: 'crypto', message: 'Use the seeded generator in random.ts (ADR 0003).' },
        { name: 'globalThis', message: PAGE_MESSAGE },
        { name: 'self', message: PAGE_MESSAGE },
        { name: 'window', message: PAGE_MESSAGE },
        { name: 'document', message: PAGE_MESSAGE },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportExpression',
          message: 'Use a static import, so that the import rules can check it.',
        },
      ],
    },
  },
  {
    files: ['src/rendering/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: folders('app', 'ui'), message: 'Rendering must not import UI.' }] },
      ],
    },
  },
  {
    files: ['src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: `${folders('app', 'rendering')}|^(three|@react-three)(/|$)`,
              message: 'UI must not import rendering code.',
            },
          ],
        },
      ],
    },
  },
);
