import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { button, startPark } from './helpers.ts';

/** Counts what the page does with sound, before any of its own code runs. */
const count = (page: Page) =>
  page.addInitScript(() => {
    const seen = { contexts: 0, sources: 0 };
    Object.assign(window, { seen });
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        seen.contexts++;
      }
      override createBufferSource() {
        seen.sources++;
        return super.createBufferSource();
      }
    };
  });
const seen = (page: Page) =>
  page.evaluate(() => (window as unknown as { seen: { contexts: number; sources: number } }).seen);

test('nothing plays before the Player does something, and then there is music', async ({
  page,
}) => {
  const asked: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/sounds/')) asked.push(request.url());
  });
  await count(page);
  await page.goto('/');
  await expect(button(page, 'New park')).toBeEnabled();
  await page.waitForTimeout(1_000);
  expect(await seen(page)).toEqual({ contexts: 0, sources: 0 });
  expect(asked).toEqual([]);
  await button(page, 'Settings').click();
  await expect.poll(async () => (await seen(page)).sources).toBeGreaterThan(0);
  expect((await seen(page)).contexts).toBe(1);
});

test('the park has sounds, and the volumes and subtitles are remembered', async ({ page }) => {
  await count(page);
  await startPark(page);
  await expect.poll(async () => (await seen(page)).sources).toBeGreaterThan(2);
  await page.keyboard.press('o');
  for (const label of ['Volume of everything', 'Music', 'Effects']) {
    await page.getByLabel(label, { exact: true }).fill('0.25');
  }
  await page.getByRole('checkbox', { name: 'Subtitles for sounds' }).uncheck();
  await page.reload();
  await button(page, 'Settings').click();
  for (const label of ['Volume of everything', 'Music', 'Effects']) {
    await expect(page.getByLabel(label, { exact: true })).toHaveValue('0.25');
  }
  await expect(page.getByRole('checkbox', { name: 'Subtitles for sounds' })).not.toBeChecked();
});
