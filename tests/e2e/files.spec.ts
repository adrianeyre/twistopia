import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { button, continuePark, startPark } from './helpers.ts';
import { busyPark, seedPark } from './parks.ts';

const importFile = (name: string, buffer: Buffer) => ({
  name,
  mimeType: 'application/octet-stream',
  buffer,
});

test('a park goes to another browser in a file, with nothing lost', async ({ page, browser }) => {
  await seedPark(page, await busyPark(), 'Busy <b>park</b>');
  await page.reload();
  const downloading = page.waitForEvent('download');
  await button(page, 'Export Busy <b>park</b>').click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('busy-b-park-b.twistopia');
  const file = await readFile(await download.path());

  const context = await browser.newContext();
  const other = await context.newPage();
  await other.goto('/');
  await other.getByTestId('import').setInputFiles(importFile('mine.twistopia', file));
  await expect(other.getByRole('button', { name: /^Load/ })).toHaveCount(1);
  // The same file again is another park. It never replaces the first.
  await other.getByTestId('import').setInputFiles(importFile('mine.twistopia', file));
  await expect(other.getByRole('button', { name: /^Load/ })).toHaveCount(2);
  await continuePark(other);
  await expect(other.getByTestId('visitors')).not.toHaveText('0');
  await context.close();
});

test('a file that is not a park is refused, and nothing changes', async ({ page }) => {
  await page.goto('/');
  await expect(button(page, 'New park')).toBeEnabled();
  const input = page.getByTestId('import');
  await input.setInputFiles(importFile('cat.twistopia', Buffer.from('not a park')));
  await expect(page.getByRole('alert')).toContainText('This is not a Twistopia park file.');
  const newer = gzipSync(JSON.stringify({ format: 'twistopia-park', version: 999 }));
  await input.setInputFiles(importFile('new.twistopia', newer));
  await expect(page.getByRole('alert')).toContainText('newer version');
  await expect(page.getByRole('button', { name: /^Load/ })).toHaveCount(0);
});

test('the reminder to export comes after a few days, and can be turned off', async ({ page }) => {
  await startPark(page, 'Precious');
  await button(page, 'Leave').click();
  await expect(button(page, 'Continue Precious')).toBeVisible();
  const reminder = page.getByRole('region', { name: 'Keep a copy of your park' });
  await expect(reminder).toBeHidden();
  const wait = () =>
    page.evaluate(() => {
      const since = Date.now() - 4 * 24 * 60 * 60 * 1000;
      const stored = JSON.stringify({ state: { since }, version: 1 });
      localStorage.setItem('twistopia-backups', stored);
    });
  await wait();
  await page.reload();
  await reminder.getByRole('button', { name: 'Not now' }).click();
  await expect(reminder).toBeHidden();
  await wait();
  await page.reload();
  await reminder.getByRole('button', { name: 'Do not remind me' }).click();
  await wait();
  await page.reload();
  await expect(button(page, 'Continue Precious')).toBeVisible();
  await expect(reminder).toBeHidden();
});
