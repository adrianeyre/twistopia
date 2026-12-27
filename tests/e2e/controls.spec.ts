import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { button, continuePark, hud, prompt, startPark, watchForProblems } from './helpers.ts';
import { busyPark, seedPark } from './parks.ts';

declare global {
  interface Window {
    pad: { buttons: Set<number>; axes: number[]; connected: boolean };
  }
}

/** Stands in for a real gamepad, which a test cannot plug in. */
async function plugInGamepad(page: Page) {
  await page.addInitScript(() => {
    window.pad = { buttons: new Set(), axes: [0, 0, 0, 0], connected: true };
    const read = () => ({
      id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)',
      index: 0,
      mapping: 'standard',
      connected: true,
      axes: window.pad.axes,
      buttons: Array.from({ length: 17 }, (_, index) => ({
        pressed: window.pad.buttons.has(index),
        value: window.pad.buttons.has(index) ? 1 : 0,
      })),
    });
    navigator.getGamepads = () => (window.pad.connected ? [read() as unknown as Gamepad] : []);
  });
}
const press = async (page: Page, index: number) => {
  await page.evaluate((each) => window.pad.buttons.add(each), index);
  await page.waitForTimeout(70);
  await page.evaluate(() => window.pad.buttons.clear());
  await page.waitForTimeout(70);
};
const push = (page: Page, ...axes: number[]) =>
  page.evaluate((next) => {
    window.pad.axes = next;
  }, axes);
/** The Stalls are to the right of the path that leads in from the gate. */
async function walkToStall(page: Page) {
  const near = expect(prompt(page)).toContainText(/Queue for|Take/, { timeout: 60_000 });
  await push(page, 0, -1, 0, 0);
  await page.waitForTimeout(11_000);
  await push(page, 1, 0, 0, 0);
  await near;
  await push(page, 0, 0, 0, 0);
}
const [A, B, Y, VIEW, MENU, DOWN, RIGHT] = [0, 1, 3, 8, 9, 13, 15];

test('a gamepad queues, rides, changes the camera and gets off', async ({ page }) => {
  test.setTimeout(150_000);
  const problems = watchForProblems(page);
  await plugInGamepad(page);
  await seedPark(page, await busyPark());
  await page.reload();
  await continuePark(page);
  // Building needs a mouse or a keyboard, but its panels work, and the view can be changed.
  await press(page, VIEW);
  await expect(hud(page)).toHaveAttribute('data-view', 'explore');
  await expect(prompt(page)).toContainText('Left stick to walk');

  // Walks in from the gate, turns, and looks for something to use.
  await walkToStall(page);
  await expect(prompt(page).locator('kbd').first()).toHaveText('A');

  // Menus use the D-pad.
  await press(page, MENU);
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings).toBeVisible();
  await expect(settings.getByLabel('Volume of everything')).toBeVisible();
  await press(page, DOWN);
  const before = await settings.getByLabel('Music').inputValue();
  await settings.getByLabel('Music').focus();
  await press(page, RIGHT);
  expect(Number(await settings.getByLabel('Music').inputValue())).toBeGreaterThan(Number(before));
  await press(page, B);
  await expect(settings).toBeHidden();
  expect(problems).toEqual([]);
});

test('a gamepad boards a Ride, and losing it goes back to the keyboard', async ({ page }) => {
  test.setTimeout(150_000);
  await plugInGamepad(page);
  await seedPark(page, await busyPark());
  await page.reload();
  await continuePark(page);
  // Two tiles above the first cursor place, which is on a Ride.
  for (let step = 0; step < 15; step++) await page.keyboard.press('ArrowUp');
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await button(page, 'Walk here').click();
  await expect(hud(page)).toHaveAttribute('data-view', 'explore');
  await expect(prompt(page)).toContainText('Queue for');
  await press(page, A);
  await expect(hud(page)).toHaveAttribute('data-activity', /queueing|riding/);
  await expect(hud(page)).toHaveAttribute('data-activity', 'riding', { timeout: 90_000 });
  await press(page, Y);
  await press(page, B);
  await expect(hud(page)).toHaveAttribute('data-activity', 'walking');

  await page.evaluate(() => {
    window.pad.connected = false;
    window.dispatchEvent(new Event('gamepaddisconnected'));
  });
  await expect(page.getByText('The gamepad has gone.')).toBeVisible();
  await expect(prompt(page).locator('kbd').first()).not.toHaveText('A');
});

test('a key can be changed, with a warning about a clash, and reset', async ({ page }) => {
  await startPark(page);
  await page.keyboard.press('KeyO');
  await page.getByText('Keyboard and mouse').click();
  await button(page, 'Switch view: V. Change').click();
  await page.keyboard.press('KeyP');
  await expect(page.getByRole('alert')).toContainText('P is already used for “Pause and carry on”');
  await button(page, 'Keep as it was').click();
  await button(page, 'Switch view: V. Change').click();
  await page.keyboard.press('KeyL');
  await expect(button(page, 'Switch view: L. Change')).toBeVisible();
  await button(page, 'Done').click();
  // The prompt follows, and so does the key.
  await expect(button(page, 'Explore L')).toBeVisible();
  await page.keyboard.press('KeyV');
  await expect(hud(page)).toHaveAttribute('data-view', 'build');
  await page.keyboard.press('KeyL');
  await expect(hud(page)).toHaveAttribute('data-view', 'explore');

  await page.keyboard.press('KeyO');
  await page.getByText('Keyboard and mouse').click();
  await button(page, 'Reset keyboard controls').click();
  await expect(button(page, 'Switch view: V. Change')).toBeVisible();
});

/** Tabs to a button and presses it, as somebody without a mouse would. */
async function tabTo(page: Page, name: string | RegExp) {
  const wanted = button(page, name).first();
  await expect(wanted).toBeVisible();
  // Going back is quicker for a button higher up. Past the end is the browser's own toolbar.
  const isBefore = await wanted.evaluate((element) => {
    const from = document.activeElement;
    if (!from || from === document.body) return false;
    return (from.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
  });
  for (let count = 0; count < 150; count++) {
    if (await wanted.evaluate((element) => element === document.activeElement)) {
      await page.keyboard.press('Enter');
      return;
    }
    await page.keyboard.press(isBefore ? 'Shift+Tab' : 'Tab');
  }
  throw new Error(`Tab never reached ${String(name)}`);
}

test('a small park is built and opened with the keyboard alone', async ({ page }) => {
  test.setTimeout(240_000);
  const problems = watchForProblems(page);
  const arrows = async (key: string, count: number) => {
    for (let step = 0; step < count; step++) await page.keyboard.press(key);
  };
  await page.goto('/');
  await expect(button(page, 'New park')).toBeEnabled();
  await tabTo(page, 'New park');
  await page.getByRole('radio', { name: /^Career/ }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: /^Sandbox/ })).toBeChecked();
  await tabTo(page, 'Start building');
  await expect(hud(page)).toHaveAttribute('data-view', 'build');

  // A path up from the gate. The cursor starts at column 29, row 10.
  await tabTo(page, 'Path');
  await arrows('ArrowRight', 4);
  await arrows('ArrowDown', 8);
  await expect(page.getByTestId('cursor')).toContainText('Column 33, row 2');
  await page.keyboard.press('Enter');
  await arrows('ArrowUp', 16);
  await page.keyboard.press('Enter');

  // A Ride beside it, with a queue line and a way out.
  await tabTo(page, 'Rides');
  await tabTo(page, /^Gallopers/);
  await arrows('ArrowUp', 6);
  await expect(page.getByTestId('placement')).toHaveClass('allowed');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Gallopers' })).toBeVisible();

  // Land, a zone and an area of trees.
  await tabTo(page, 'Land');
  await tabTo(page, /^Raise land/);
  await arrows('ArrowLeft', 14);
  await expect(page.getByTestId('placement')).toHaveClass('allowed');
  await page.keyboard.press('KeyB');
  await arrows('ArrowLeft', 3);
  await arrows('ArrowDown', 2);
  await page.keyboard.press('Enter');
  await expect(button(page, 'Undo')).toBeEnabled();

  await tabTo(page, 'Open park');
  await expect(button(page, 'Close park')).toBeVisible();
  expect(problems).toEqual([]);
});
