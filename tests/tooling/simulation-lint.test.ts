import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

async function errorsFor(code: string, filePath = 'src/simulation/example.ts'): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((message) => message.ruleId ?? message.message);
}

describe('lint rules that protect the simulation', () => {
  it.each([
    ["import '../rendering/Scene';", 'no-restricted-imports'],
    ["import '../ui/Hud';", 'no-restricted-imports'],
    ["import '../../src/ui/Hud';", 'no-restricted-imports'],
    ["export * from '../rendering';", 'no-restricted-imports'],
    ["import 'three';", 'no-restricted-imports'],
    ["export const load = () => import('../ui/Hud');", 'no-restricted-syntax'],
    ['export const a = Math.random();', 'no-restricted-properties'],
    ['export const { random } = Math;', 'no-restricted-properties'],
    ['export const a = Date.now();', 'no-restricted-globals'],
    ['export const a = new Date();', 'no-restricted-globals'],
    ['export const a = performance.now();', 'no-restricted-globals'],
    ['export const a = globalThis.performance.now();', 'no-restricted-globals'],
  ])('rejects %s', async (code, rule) => {
    expect(await errorsFor(code)).toContain(rule);
  });

  it('accepts imports from inside the simulation', async () => {
    expect(await errorsFor("import '../vector.ts';", 'src/simulation/coaster/a.ts')).toEqual([]);
  });

  it('leaves code outside the simulation free to use the clock', async () => {
    expect(await errorsFor('export const a = performance.now();', 'src/worker/a.ts')).toEqual([]);
  });
});
