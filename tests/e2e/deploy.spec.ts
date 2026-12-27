import { constants, cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { build } from 'vite';
import type { Plugin } from 'vite';
import { keepOldFiles } from '../../scripts/old-files.ts';
import { servePages } from '../../scripts/pages-server.ts';
import { button, continuePark, hud, startPark, watchForProblems } from './helpers.ts';

/** Makes every script different, as a new version of the game would. */
const nextVersion = (): Plugin => ({
  name: 'next-version',
  transform: (code, id) =>
    /src\/(app\/main\.tsx|worker\/simulation\.worker\.ts|storage\/park-file\.ts)$/.test(id)
      ? `${code}\nglobalThis.gameVersion = 'next';`
      : id.includes('virtual:credits')
        ? code.replace('export default {', "export default {'version': 'next',")
        : undefined,
});

const buildInto = (outDir: string, publicDir: string, plugins: Plugin[] = []) =>
  build({
    logLevel: 'error',
    publicDir,
    build: { outDir, emptyOutDir: true },
    plugins,
    worker: { plugins: () => plugins },
  });

test('a tab that is open carries on when a new version is deployed', async ({ page }) => {
  test.skip(Boolean(process.env['TWISTOPIA_URL']), 'It deploys to a server of its own');
  test.setTimeout(180_000);
  const folder = mkdtempSync(join(tmpdir(), 'deploy-'));
  const [before, after, files] = ['before', 'after', 'files'].map((name) => join(folder, name)) as [
    string,
    string,
    string,
  ];
  // In the new version, the model of the Gallopers has changed.
  cpSync('public', files, { recursive: true, mode: constants.COPYFILE_FICLONE });
  cpSync(join(files, 'models/pirate-galleon.glb'), join(files, 'models/gallopers.glb'));
  await buildInto(before, 'public');
  await buildInto(after, files, [nextVersion()]);
  await keepOldFiles(before, undefined);

  const site = await servePages(before);
  try {
    const problems = watchForProblems(page);
    const version = () =>
      page.evaluate(() => (globalThis as { gameVersion?: string }).gameVersion ?? 'first');
    const answers = new Map<string, number>();
    page.on('response', (response) => {
      answers.set(new URL(response.url()).pathname, response.status());
    });
    const found = (name: RegExp) =>
      [...answers].filter(([path]) => name.test(path)).map(([, status]) => status);

    await startPark(page, 'Still here', site.address);
    // The first models have arrived, and the Gallopers have not been asked for.
    await expect.poll(() => found(/person|park-gate/)).toEqual([200, 200]);

    const { current, old } = await keepOldFiles(after, site.address);
    // Only what changed is there twice: a model, and the scripts.
    expect(old).toBeGreaterThan(3);
    expect(old).toBeLessThan(current / 4);
    site.deploy(after);

    // A model that this tab has not asked for before.
    expect(found(/models\/gallopers/)).toEqual([]);
    await button(page, 'Rides').click();
    await button(page, /^Gallopers/).click();
    await page.mouse.move(480, 270);
    await expect.poll(() => found(/models\/gallopers/)).toEqual([200]);
    await page.keyboard.press('Escape');

    // The rest of its scripts: the credits, park files and a new Worker.
    await button(page, 'Leave').click();
    await button(page, 'Credits').click();
    await expect(page.getByRole('dialog')).toContainText('Adrian Eyre');
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).last().click();
    const downloading = page.waitForEvent('download');
    await button(page, 'Export Still here').click();
    await downloading;
    await continuePark(page);
    expect(await version()).toBe('first');
    await button(page, 'Leave').click();

    // The next visit gets the new version, and the park is still there.
    await page.goto(`${site.address}/?again`);
    expect(await version()).toBe('next');
    await continuePark(page);
    await expect(hud(page)).toContainText('Still here');
    expect(site.missing).toEqual([]);
    expect(problems).toEqual([]);
  } finally {
    await site.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
