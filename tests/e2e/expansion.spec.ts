import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { button, buildAt, hud, startPark, watchForProblems } from './helpers.ts';

/** Buying land, choosing a start building, and choosing where the Avatar starts. */

const avatar = async (page: Page) => {
  await page.waitForFunction(() => window.measured?.session.layout);
  return page.evaluate(() => {
    const { x, z } = window.measured?.session.avatar ?? { x: 0, z: 0 };
    return { x, z };
  });
};
const person = (page: Page) => button(page, 'Choose where to start exploring');

test('the Player buys land and builds on it', async ({ page }) => {
  const problems = watchForProblems(page);
  await startPark(page, 'Big park', '/?measure');
  await button(page, 'Buy land').click();
  const dialog = page.getByRole('dialog', { name: 'Buy land' });
  await expect(dialog.getByText('4 of 16')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Far west, far north: Too far' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'West, north: For sale', exact: true }).click();
  await dialog.getByRole('button', { name: /^Buy for/ }).click();
  await expect(dialog.getByText('5 of 16')).toBeVisible();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await button(page, 'Rides').click();
  await page.getByRole('button', { name: /^Gallopers/ }).click();
  await buildAt(page, { x: 12, z: -8 });
  await expect
    .poll(() => page.evaluate(() => window.measured?.session.layout?.objects[0]?.z))
    .toBe(-10);
  await page.screenshot({ path: 'test-results/land.png' });
  expect(problems).toEqual([]);
});

test('the Player chooses the start building of a new Coaster', async ({ page }) => {
  await startPark(page, 'Stations', '/?measure');
  await button(page, 'Coasters').click();
  await page.getByRole('button', { name: /^New Wooden Coaster/ }).click();
  await buildAt(page, { x: 24, z: 44 });
  const editor = page.getByRole('region', { name: /^Track of/ });
  await editor.getByRole('button', { name: 'Castle wall' }).click();
  await expect(editor.getByText('Start building: Castle wall')).toBeVisible();
  await expect(editor.getByRole('button', { name: 'Castle wall' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/station.png' });
  await editor.getByRole('button', { name: /^Add piece/ }).click();
  await expect(editor.getByText('Start building: Castle wall')).toBeVisible();
});

test('the person is dragged onto the map, and explore mode starts there', async ({ page }) => {
  await startPark(page, 'Start here', '/?measure');
  const before = await avatar(page);
  const from = await person(page).boundingBox();
  if (!from) throw new Error('There is no person to drag.');
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(520, 260, { steps: 8 });
  await expect(page.locator('.avatar-carried')).toBeVisible();
  await page.screenshot({ path: 'test-results/person.png' });
  await page.mouse.up();
  await expect(page.locator('.avatar-carried')).toHaveCount(0);
  await expect(hud(page)).toHaveAttribute('data-view', 'build');
  await expect(page.getByText('You will start exploring here.')).toBeVisible();
  const chosen = await avatar(page);
  expect(Math.hypot(chosen.x - before.x, chosen.z - before.z)).toBeGreaterThan(5);
  await button(page, /^Explore/).click();
  await expect(hud(page)).toHaveAttribute('data-view', 'explore');
  expect(await avatar(page)).toEqual(chosen);
});

test('the person can be placed from the keyboard, or put back', async ({ page }) => {
  await startPark(page, 'Keys', '/?measure');
  const before = await avatar(page);
  await person(page).focus();
  await page.keyboard.press('Enter');
  await expect(person(page)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(person(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await avatar(page)).toEqual(before);
  await person(page).focus();
  await page.keyboard.press('Enter');
  await buildAt(page, { x: 22, z: 48 });
  await expect.poll(() => avatar(page)).toEqual({ x: (22.5 - 32) * 3, z: (48.5 - 32) * 3 });
  // Letting go over a panel puts it back.
  const from = await person(page).boundingBox();
  if (!from) throw new Error('There is no person to drag.');
  await page.mouse.move(from.x + 10, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(from.x - 60, from.y + 12, { steps: 4 });
  await page.mouse.up();
  await expect(person(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await avatar(page)).toEqual({ x: (22.5 - 32) * 3, z: (48.5 - 32) * 3 });
});
