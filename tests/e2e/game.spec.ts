import { expect, test } from '@playwright/test';
import {
  button,
  buildAt,
  continuePark,
  hud,
  prompt,
  startPark,
  watchForProblems,
} from './helpers.ts';
import { busyPark, seedPark } from './parks.ts';

test('opens a lit 3D park, without errors or third-party requests', async ({ page, baseURL }) => {
  const problems = watchForProblems(page);
  const origins = new Set<string>();
  page.context().on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http')) origins.add(url.origin);
  });

  await startPark(page);
  const view = page.getByRole('img', { name: '3D view of the park' });
  await expect(view).toBeVisible();
  // Every model has to arrive under the policy that the built page carries.
  await page.waitForLoadState('networkidle');
  // A picture of one flat colour would compress to almost nothing.
  expect((await view.screenshot()).byteLength).toBeGreaterThan(30_000);
  await expect(page.locator('.notice')).toHaveCount(0);
  expect(problems).toEqual([]);
  expect([...origins]).toEqual([baseURL]);
});

test('switches between building and exploring ten times without errors', async ({ page }) => {
  const problems = watchForProblems(page);
  await seedPark(page, await busyPark());
  await continuePark(page);
  const step = () => page.getByTestId('date').textContent();
  const before = await step();
  for (let time = 0; time < 10; time++) {
    // Half by key and half by button.
    if (time % 4 < 2) await page.keyboard.press('v');
    else await button(page, time % 2 === 0 ? /^Explore/ : /^Build V/).click();
    await expect(hud(page)).toHaveAttribute('data-view', time % 2 === 0 ? 'explore' : 'build');
    await page.waitForTimeout(300);
  }
  // The same park has carried on all the while.
  await expect.poll(step).not.toBe(before);
  await expect(page.getByTestId('visitors')).not.toHaveText('0');
  expect(problems).toEqual([]);
});

test('pauses and changes speed in both views', async ({ page }) => {
  await seedPark(page, await busyPark());
  await continuePark(page);
  for (const view of ['build', 'explore']) {
    await expect(hud(page)).toHaveAttribute('data-view', view);
    await page.keyboard.press('p');
    await expect(button(page, 'Pause')).toHaveAttribute('aria-pressed', 'true');
    const date = await page.getByTestId('date').textContent();
    await page.waitForTimeout(1500);
    await expect(page.getByTestId('date')).toHaveText(date ?? '');
    await page.keyboard.press('3');
    await expect(button(page, 'Very fast')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('date')).not.toHaveText(date ?? '');
    await page.keyboard.press('v');
  }
});

test('lays a path by dragging, and undoes it', async ({ page }) => {
  await startPark(page);
  await button(page, 'Path').click();
  await page.mouse.move(480, 200);
  await page.mouse.down();
  await page.mouse.move(600, 260, { steps: 6 });
  await expect(page.getByTestId('placement')).toHaveClass('allowed');
  await page.mouse.up();
  await expect(button(page, 'Undo')).toBeEnabled();
  await button(page, 'Undo').click();
  await expect(button(page, 'Undo')).toBeDisabled();
  await button(page, 'Redo').click();
  await expect(button(page, 'Undo')).toBeEnabled();
});

test('builds a complete Coaster, piece by piece, and passes its test run', async ({ page }) => {
  test.setTimeout(180_000);
  await startPark(page);
  await button(page, 'Coasters').click();
  await button(page, /^Wooden Coaster/).click();
  await buildAt(page, { x: 12, z: 54 });
  const editor = page.getByRole('region', { name: /^Track of/ });
  await expect(editor).toBeVisible();
  const length = editor.locator('.figures dd').first();
  await expect(length).toHaveText('18 m');

  interface Piece {
    kind?: 'Lift hill' | 'Brakes';
    metres: number;
    slope?: number;
    bank?: number;
    right?: boolean;
  }
  const pieces: Piece[] = [
    { kind: 'Lift hill', metres: 9, slope: 20 },
    { kind: 'Lift hill', metres: 15, slope: 20 },
    { kind: 'Lift hill', metres: 9 },
    { metres: 20, right: true },
    { metres: 3 },
    { metres: 20, right: true },
    { metres: 9, slope: -25 },
    { metres: 8, slope: -25 },
    { metres: 9 },
    { metres: 26 },
    { kind: 'Brakes', metres: 12 },
    { metres: 20, right: true, bank: 30 },
  ];
  let total = 18;
  for (const { kind, metres, slope = 0, bank = 0, right } of pieces) {
    await editor.getByRole('button', { name: kind ?? 'Track', exact: true }).click();
    await editor.getByRole('button', { name: right ? 'Right 90 degrees' : 'Straight on' }).click();
    await editor.getByRole('slider', { name: 'Length' }).fill(String(metres));
    await editor.getByRole('slider', { name: 'Slope at the end' }).fill(String(slope));
    await editor.getByRole('slider', { name: 'Banking at the end' }).fill(String(bank));
    await expect(page.getByTestId('placement')).toHaveClass('allowed');
    await editor.getByRole('button', { name: /^Add piece/ }).click();
    total += metres;
    await expect(length).toHaveText(`${total} m`);
  }

  await editor.getByRole('button', { name: 'Close the circuit' }).click();
  await expect(editor).toContainText('The circuit is closed');
  await button(page, 'Very fast').click();
  await editor.getByRole('button', { name: 'Test run' }).click();
  await expect(page.getByTestId('test-result')).toContainText('Passed', { timeout: 60_000 });

  // Changing the track takes the pass away.
  await editor.getByRole('button', { name: /^Remove last piece/ }).click();
  await expect(editor.getByRole('button', { name: 'Close the circuit' })).toBeVisible();
});

test('a park is saved, renamed, loaded and deleted', async ({ page }) => {
  await startPark(page, 'Sunny Sands');
  await button(page, 'Rides').click();
  await button(page, /^Gallopers/).click();
  await buildAt(page, { x: 24, z: 50 });
  await expect(page.getByRole('region', { name: 'Gallopers' })).toBeVisible();
  await button(page, 'Leave').click();

  await expect(page.getByRole('heading', { name: 'Twistopia' })).toBeVisible();
  await expect(page.getByText(/March, year 1\. Saved/)).toBeVisible();
  await button(page, 'Rename Sunny Sands').click();
  await page.getByRole('textbox', { name: 'Park name' }).fill('Windy Heights');
  await button(page, 'Rename').click();
  await expect(button(page, 'Load Windy Heights')).toBeVisible();

  await page.reload();
  await button(page, 'Load Windy Heights').click();
  await expect(page.getByRole('heading', { name: 'Windy Heights' })).toBeVisible();
  // The Ride came back too, so its place is taken.
  await button(page, 'Rides').click();
  await button(page, /^Gallopers/).click();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('placement')).toContainText(/in the way/);
  await page.keyboard.press('Escape');

  await button(page, 'Leave').click();
  await button(page, 'Delete Windy Heights').click();
  await button(page, 'Keep it').click();
  await expect(button(page, 'Load Windy Heights')).toBeVisible();
  await button(page, 'Delete Windy Heights').click();
  await button(page, 'Delete park').click();
  await expect(page.getByRole('heading', { name: 'Your parks' })).toHaveCount(0);
});

test('a damaged save says so, and does not stop the others', async ({ page }) => {
  const park = await busyPark();
  await seedPark(page, { ...park, id: 'good' }, 'Good park');
  await seedPark(page, { ...park, id: 'bad', state: park.state.slice(0, 900) }, 'Bad park');
  await button(page, 'Load Bad park').click();
  await expect(page.getByRole('alert')).toContainText('damaged');
  await button(page, 'Load Good park').click();
  await expect(hud(page)).toHaveAttribute('data-view', 'build');
  await expect(page.getByTestId('visitors')).not.toHaveText('0');
});

test('the title screen and building work by keyboard alone', async ({ page }) => {
  await page.goto('/');
  await expect(button(page, 'New park')).toBeEnabled();
  const focusOn = async (name: string | RegExp) => {
    // Each panel has a handle and a button to hide it.
    for (let press = 0; press < 60; press++) {
      const target = button(page, name).first();
      if (await target.evaluate((element) => element === document.activeElement)) return;
      await page.keyboard.press('Tab');
    }
    throw new Error(`The Tab key never reached ${String(name)}`);
  };
  await focusOn('New park');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('textbox', { name: 'Park name' })).toBeFocused();
  await page.keyboard.type('Keys only');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Keys only' })).toBeVisible();

  await focusOn('Rides');
  await page.keyboard.press('Enter');
  // The list opens above its button.
  const choice = button(page, /^Gallopers/);
  await expect(choice).toBeVisible();
  for (let press = 0; press < 40; press++) {
    if (await choice.evaluate((element) => element === document.activeElement)) break;
    await page.keyboard.press('Shift+Tab');
  }
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Gallopers' })).toBeVisible();
});

test('the mouse looks around, and Escape releases it', async ({ page, browserName }) => {
  // It refuses on any page, with "Pointer lock requires the window to have focus".
  test.skip(browserName === 'webkit', 'The WebKit in Playwright never captures the mouse.');
  await startPark(page);
  await page.keyboard.press('v');
  await expect(prompt(page)).toContainText('to walk');
  const isCaptured = () => page.evaluate(() => document.pointerLockElement !== null);
  await page.locator('.view').click();
  await expect.poll(isCaptured).toBe(true);
  await page.mouse.move(700, 270);
  await page.keyboard.press('Escape');
  await expect.poll(isCaptured).toBe(false);
});

test('comfort settings work by keyboard alone, and are remembered', async ({ page }) => {
  await startPark(page);
  await page.keyboard.press('o');
  const shake = page.getByRole('checkbox', { name: 'Reduce camera shake' });
  const motion = page.getByRole('checkbox', { name: 'Reduce camera motion' });
  await expect(shake).not.toBeChecked();
  await expect(shake).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(shake).toBeChecked();
  await expect(motion).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.reload();
  await button(page, 'Settings').press('Enter');
  await expect(shake).toBeChecked();
  await expect(motion).toBeChecked();
});

test('shows money in the income report', async ({ page }) => {
  await seedPark(page, await busyPark());
  await continuePark(page);
  await page.keyboard.press('i');
  const report = page.getByRole('dialog', { name: 'Income report' });
  await expect(report.getByRole('row', { name: /Ride tickets/ })).toContainText('£');
  await expect(report.getByRole('row', { name: /Building/ })).toContainText('-£');
  await page.keyboard.press('Escape');
  await expect(report).toBeHidden();
});

test.describe('on a device that asks for reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('starts with the reduced options on, and lets the Player change them', async ({ page }) => {
    await page.goto('/');
    await button(page, 'Settings').click();
    const motion = page.getByRole('checkbox', { name: 'Reduce camera motion' });
    await expect(motion).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Reduce camera shake' })).toBeChecked();
    await motion.uncheck();
    await page.reload();
    await button(page, 'Settings').click();
    await expect(motion).not.toBeChecked();
  });
});
