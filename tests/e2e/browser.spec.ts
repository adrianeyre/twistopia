import { expect, test } from '@playwright/test';
import { plainName } from '../../scripts/hashed-files.ts';
import { FIRST_FILES, LARGEST_FIRST_DOWNLOAD, linksIn } from '../../scripts/download-size.ts';
import { button, hud, startPark } from './helpers.ts';

/** The browser itself: what it downloads, and what happens when it lets the game down. */

test('a new park needs only the files that the download check counts', async ({ page }) => {
  const sizes = new Map<string, number>();
  const texts: string[] = [];
  page.on('response', (response) => {
    const file = plainName(new URL(response.url()).pathname.slice(1)) || 'index.html';
    void response.body().then(
      (body) => {
        sizes.set(file, body.length);
        if (/\.(html|js)$/.test(file)) texts.push(body.toString());
      },
      () => undefined,
    );
  });
  await startPark(page);
  await page.waitForLoadState('networkidle');
  // The sizes come a moment after the files do.
  await expect.poll(() => [...sizes.keys()]).toContain('models/person.glb');
  await expect.poll(() => [...sizes.keys()]).toContain('models/park-gate.glb');
  const counted = new Set(['index.html', ...FIRST_FILES, ...texts.flatMap(linksIn)]);
  expect([...sizes.keys()].filter((file) => !counted.has(file))).toEqual([]);
  const total = [...sizes.values()].reduce((sum, bytes) => sum + bytes, 0);
  expect(total).toBeGreaterThan(1_000_000);
  expect(total).toBeLessThan(LARGEST_FIRST_DOWNLOAD);
  // A Ride comes only when it is wanted.
  const model = page.waitForRequest(/models\/gallopers-\w+\.glb/);
  await button(page, 'Rides').click();
  await button(page, /^Gallopers/).click();
  await page.mouse.move(480, 270);
  await model;
});

test('the page describes itself to search engines and link previews', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/theme park game/);
  const data = await page.locator('script[type="application/ld+json"]').textContent();
  expect(data).toContain('"VideoGame"');
  // The share picture and the icons are on this site, whatever its address.
  const addresses = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLLinkElement>('link[rel*="icon"], link[rel="manifest"]')].map(
      ({ href }) => new URL(href).pathname,
    ),
  );
  expect(addresses).toHaveLength(4);
  const files = ['/og-image.jpg', '/robots.txt', '/sitemap.xml', '/llms.txt', '/icon-512.png'];
  for (const file of [...addresses, ...files]) {
    const answer = await request.get(file);
    expect(answer.status(), file).toBe(200);
    // `vite preview` answers with the page when there is no such file.
    expect(answer.headers()['content-type'], file).not.toContain('text/html');
  }
});

test('a slow download shows how far it has got', async ({ page }) => {
  let letGo: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => (letGo = resolve));
  await page.route('**/models/*.glb', async (route) => {
    await wait;
    await route.continue();
  });
  await startPark(page);
  const progress = page.getByRole('progressbar', { name: /Loading models: 0 of \d/ });
  await expect(progress).toBeVisible();
  letGo();
  await expect(progress).toBeHidden();
});

test('a browser without WebGL 2 gets a clear message', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
      return kind === 'webgl2' ? null : Reflect.apply(real, this, [kind]);
    } as typeof real;
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('This browser cannot run the game');
  await expect(page.getByRole('alert')).toContainText('WebGL 2');
  await expect(button(page, 'New park')).toBeHidden();
});

test('losing the graphics card pauses and saves the park, and it comes back', async ({ page }) => {
  await startPark(page);
  await button(page, 'Open park').click();
  await button(page, 'Fast').click();
  await expect(button(page, 'Fast')).toHaveAttribute('aria-pressed', 'true');
  const lose = () =>
    page.locator('.view canvas').evaluate((canvas: HTMLCanvasElement) => {
      const extension = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context');
      (window as { lost?: WEBGL_lose_context | null }).lost = extension ?? null;
      extension?.loseContext();
    });
  const message = page.getByRole('dialog', { name: 'The 3D view has stopped' });

  await lose();
  await expect(message).toContainText('the park has been saved');
  await expect(button(page, 'Pause')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => (window as { lost?: WEBGL_lose_context }).lost?.restoreContext());
  await expect(message).toBeHidden();
  await expect(button(page, 'Fast')).toHaveAttribute('aria-pressed', 'true');

  // This time it never comes back, so the Player asks for a new view.
  await lose();
  await button(page, 'Draw the park again').click();
  await expect(message).toBeHidden();
  await expect(button(page, 'Fast')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Close park')).toBeVisible();
  await expect(hud(page)).toHaveAttribute('data-view', 'build');
  const isLost = await page
    .locator('.view canvas')
    .evaluate((canvas: HTMLCanvasElement) => canvas.getContext('webgl2')?.isContextLost());
  expect(isLost).toBe(false);
});
