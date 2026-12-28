import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import {
  button,
  continuePark,
  expectToFit,
  hud,
  prompt,
  startPark,
  visit,
  watchForProblems,
} from './helpers.ts';
import { funfair, seedPark } from './parks.ts';
import type { Funfair } from './parks.ts';

/** Photo mode, pictures of rides, games, events and touch (stage 7). */

async function openFunfair(page: Page): Promise<Funfair['ids']> {
  const { park, ids } = await funfair();
  await seedPark(page, park);
  await page.goto('/?measure');
  await continuePark(page);
  return ids;
}

/** Everything that the page sends anywhere but to its own site. */
function watchForUploads(page: Page): string[] {
  const sent: string[] = [];
  page.on('request', (request) => {
    const { protocol, hostname } = new URL(request.url());
    const isOwn = hostname === 'localhost' || ['blob:', 'data:'].includes(protocol);
    if (!isOwn || request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
  });
  return sent;
}

const PNG = '89504e470d0a1a0a';

test('photo mode saves a picture to the device, and sends nothing', async ({ page }) => {
  const problems = watchForProblems(page);
  const sent = watchForUploads(page);
  await startPark(page);
  await page.keyboard.press('j');
  const panel = page.getByRole('region', { name: 'Photo mode' });
  await expect(panel).toBeVisible();
  // Nothing else is in the way of the picture.
  await expect(button(page, 'Select')).toHaveCount(0);
  await expectToFit(page, panel, () => panel.getByRole('button').all());
  // The tick shows what the park does, which takes a moment.
  const freeze = panel.getByRole('checkbox', { name: 'Freeze the park' });
  await freeze.click();
  await expect(freeze).toBeChecked();
  await panel.getByRole('slider', { name: 'Zoom' }).fill('80');
  const saving = page.waitForEvent('download');
  await panel.getByRole('button', { name: /^Take a picture/ }).click();
  const download = await saving;
  expect(download.suggestedFilename()).toMatch(/^twistopia-my-park-\d+\.png$/);
  const picture = await readFile(await download.path());
  expect(picture.subarray(0, 8).toString('hex')).toBe(PNG);
  // An empty view would shrink to almost nothing.
  expect(picture.length).toBeGreaterThan(50_000);
  await page.keyboard.press('Escape');
  await expect(hud(page)).toHaveAttribute('data-view', 'build');
  await expect(button(page, 'Normal speed')).toHaveAttribute('aria-pressed', 'true');
  expect(sent).toEqual([]);
  expect(problems).toEqual([]);
});

test('a drive on the Dodgems has a score, and pictures afterwards', async ({ page }) => {
  test.setTimeout(240_000);
  const problems = watchForProblems(page);
  const ids = await openFunfair(page);
  await visit(page, ids.dodgems);
  await expect(prompt(page)).toContainText('Queue for Dodgems');
  await page.keyboard.press('e');
  await expect(hud(page)).toHaveAttribute('data-activity', 'riding', { timeout: 90_000 });
  await expect(page.getByTestId('bumps')).toHaveText('0');
  await page.keyboard.down('w');
  await expect(hud(page)).toHaveAttribute('data-activity', 'walking', { timeout: 120_000 });
  await page.keyboard.up('w');
  await expect(page.locator('.notices')).toContainText('on the Dodgems');
  await button(page, 'Look at them').click();
  const album = page.getByRole('dialog', { name: 'You on Dodgems' });
  await expect(album.getByRole('img').first()).toBeVisible();
  // One whole picture, and the way out, without any scrolling.
  await expectToFit(page, album, () =>
    Promise.resolve([
      album.getByRole('heading'),
      album.getByRole('img').first(),
      album.getByRole('button', { name: 'Save picture 1' }),
      album.getByRole('button', { name: 'Done' }),
    ]),
  );
  const saving = page.waitForEvent('download');
  await album.getByRole('button', { name: 'Save picture 1' }).click();
  expect((await saving).suggestedFilename()).toMatch(/^twistopia-dodgems-1\.png$/);
  await album.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByTestId('ride-pictures')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('the games are played by keyboard, and give a prize', async ({ page }) => {
  test.setTimeout(180_000);
  const problems = watchForProblems(page);
  const ids = await openFunfair(page);
  for (const [id, name, verb, tries] of [
    [ids.gallery, 'Shooting Gallery', 'Fire', 20],
    [ids.ducks, 'Hook-a-Duck', 'Dip the hook', 10],
  ] as const) {
    await visit(page, id);
    await expect(prompt(page)).toContainText(`Play ${name}`);
    await page.keyboard.press('e');
    const game = page.getByRole('dialog', { name });
    await game.getByRole('checkbox', { name: 'Gentle games' }).check();
    await game.getByRole('button', { name: 'Play', exact: true }).click();
    // Down to where the targets go past, and then patience.
    const height = async () => Number(await page.getByTestId('aim').getAttribute('data-y'));
    for (let press = 0; press < 40 && !((await height()) >= 45); press++) {
      await page.keyboard.press('ArrowDown');
    }
    for (let turn = 0; turn < tries; turn++) {
      if (!(await game.getByRole('button', { name: verb }).isEnabled())) break;
      await page.keyboard.press('Space');
      await page.waitForTimeout(700);
    }
    await expect(page.getByTestId('result')).toContainText('You win a prize');
    await game.getByRole('button', { name: 'Take your prize' }).click();
    await expect(page.getByRole('region', { name: 'What you are carrying' })).toBeVisible();
  }
  expect(problems).toEqual([]);
});

test('events are chosen by the Player, and can be turned off', async ({ page }) => {
  await openFunfair(page);
  await button(page, 'Events').click();
  const dialog = page.getByRole('dialog', { name: 'Events and passes' });
  const now = () => page.evaluate(() => window.measured?.session.view?.snapshot.event);
  await dialog.getByRole('button', { name: /Halloween/ }).click();
  await expect.poll(now).toBe('halloween');
  await dialog.getByRole('button', { name: /Christmas/ }).click();
  await expect.poll(now).toBe('christmas');
  await dialog.getByRole('button', { name: /^(Off|Never|None)/ }).click();
  await expect.poll(now).toBeFalsy();
});

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('builds, explores and rides', async ({ page, browserName }) => {
    test.setTimeout(240_000);
    const problems = watchForProblems(page);
    const ids = await openFunfair(page);
    // A phone is laid out for touch from the start, but opening the park here used the mouse.
    await page.evaluate(() =>
      document.body.dispatchEvent(
        new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }),
      ),
    );
    await expect(page.locator('html')).toHaveAttribute('data-device', 'touch');
    await button(page, 'Rides').tap();
    await button(page, /^Balloon Wheel/).tap();
    const count = () => page.evaluate(() => window.measured?.session.layout?.objects.length ?? 0);
    const before = await count();
    // Taps choose the place, and only the button builds.
    const build = button(page, 'Build here');
    for (const [x, y] of [
      [300, 300],
      [90, 330],
      [320, 420],
      [80, 420],
      [200, 200],
    ] as const) {
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(300);
      if (await build.isEnabled()) break;
    }
    expect(await count()).toBe(before);
    await build.tap();
    await expect.poll(count).toBe(before + 1);
    await expect(page.getByRole('region', { name: 'Balloon Wheel' })).toBeVisible();

    if (browserName === 'chromium') await moveWithFingers(page);

    await visit(page, ids.dodgems);
    await expect(page.getByTestId('stick')).toBeVisible();
    await button(page, /^Queue for Dodgems/).tap();
    await expect(hud(page)).toHaveAttribute('data-activity', 'riding', { timeout: 90_000 });
    await expect(prompt(page)).toContainText('Use the stick');
    await button(page, 'Skip ride').tap();
    await expect(hud(page)).toHaveAttribute('data-activity', 'walking');
    if (browserName === 'chromium') await walkWithStick(page);
    expect(problems).toEqual([]);
  });
});

/** Only Chromium lets a test move more than one finger, so this uses its own language. */
async function fingersOn(page: Page) {
  const client = await page.context().newCDPSession(page);
  return async (type: 'touchStart' | 'touchMove' | 'touchEnd', at: number[][]) => {
    const touchPoints = at.map(([x = 0, y = 0], id) => ({ x, y, id }));
    await client.send('Input.dispatchTouchEvent', { type, touchPoints });
  };
}

async function moveWithFingers(page: Page): Promise<void> {
  const touch = await fingersOn(page);
  await page.evaluate(() => window.measured?.session.build.cancel());
  const goal = () =>
    page.evaluate(() => {
      const camera = window.measured?.session.build.camera.goal;
      if (!camera) throw new Error('There is no camera');
      return camera;
    });
  const start = await goal();
  await touch('touchStart', [[200, 300]]);
  await touch('touchMove', [[230, 300]]);
  await touch('touchMove', [[290, 340]]);
  await touch('touchEnd', []);
  const slid = await goal();
  expect(Math.hypot(slid.x - start.x, slid.z - start.z)).toBeGreaterThan(2);
  await touch('touchStart', [
    [150, 300],
    [230, 300],
  ]);
  await touch('touchMove', [
    [110, 300],
    [270, 300],
  ]);
  await touch('touchEnd', []);
  expect((await goal()).distance).toBeLessThan(slid.distance * 0.7);
}

async function walkWithStick(page: Page): Promise<void> {
  const touch = await fingersOn(page);
  const box = await page.getByTestId('stick').boundingBox();
  if (!box) throw new Error('There is no stick');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const walked = () => page.evaluate(() => window.measured?.session.avatar.walked ?? 0);
  const from = await walked();
  await touch('touchStart', [[x, y]]);
  await touch('touchMove', [[x, y - 40]]);
  await expect.poll(walked).toBeGreaterThan(from + 0.5);
  await touch('touchEnd', []);
  const facing = () => page.evaluate(() => window.measured?.session.controls.look.yaw ?? 0);
  const yaw = await facing();
  await touch('touchStart', [[250, 400]]);
  await touch('touchMove', [[320, 400]]);
  await touch('touchEnd', []);
  expect(await facing()).not.toBeCloseTo(yaw, 2);
}
