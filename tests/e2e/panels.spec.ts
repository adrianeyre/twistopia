import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { button, continuePark, startPark, watchForProblems } from './helpers.ts';
import { busyPark, seedPark } from './parks.ts';

/** Moving and hiding the panels of buttons, the one kind of dialog, and the places for parks. */

const panel = (page: Page, name: string) => page.locator(`[data-panel="${name}"]`);
const boxOf = async (page: Page, name: string) => {
  const box = await panel(page, name).boundingBox();
  if (!box) throw new Error(`There is no ${name} panel`);
  return box;
};

test('a panel can be dragged with the mouse, and stays there after a reload', async ({ page }) => {
  const problems = watchForProblems(page);
  await startPark(page);
  const before = await boxOf(page, 'clock');
  const grip = await button(page, 'Move Date and speed').boundingBox();
  if (!grip) throw new Error('There is no handle');
  await page.mouse.move(grip.x + 10, grip.y + 10);
  await page.mouse.down();
  await page.mouse.move(grip.x - 40, grip.y + 200, { steps: 6 });
  await page.mouse.up();
  const after = await boxOf(page, 'clock');
  expect(after.x).toBeCloseTo(before.x - 50, -1);
  expect(after.y).toBeCloseTo(before.y + 190, -1);
  // Its buttons still work there.
  await button(page, 'Pause').click();
  await expect(button(page, 'Pause')).toHaveAttribute('aria-pressed', 'true');

  await button(page, 'Leave').click();
  await page.reload();
  await continuePark(page);
  const later = await boxOf(page, 'clock');
  expect(later.y).toBeCloseTo(after.y, -1);

  // It cannot be lost off the edge, or by making the window smaller.
  const again = await button(page, 'Move Date and speed').boundingBox();
  if (!again) throw new Error('There is no handle');
  await page.mouse.move(again.x + 10, again.y + 10);
  await page.mouse.down();
  await page.mouse.move(958, 538, { steps: 6 });
  await page.mouse.up();
  await page.setViewportSize({ width: 700, height: 480 });
  const small = await boxOf(page, 'clock');
  expect(small.x + small.width).toBeLessThanOrEqual(701);
  expect(small.y + small.height).toBeLessThanOrEqual(481);
  expect(problems).toEqual([]);
});

test('panels can be hidden, brought back and moved without a mouse', async ({ page }) => {
  await startPark(page);
  await button(page, 'Hide Run the park').click();
  await expect(panel(page, 'manage')).toHaveCount(0);
  await expect(button(page, 'Panels')).toBeFocused();
  await button(page, 'Leave').click();
  await page.reload();
  await continuePark(page);
  await expect(panel(page, 'manage')).toHaveCount(0);

  await button(page, 'Panels').click();
  await page.getByRole('checkbox', { name: 'Run the park' }).check();
  await page.getByRole('combobox', { name: 'Place of Run the park' }).selectOption('Bottom right');
  await button(page, 'Done').click();
  const corner = await boxOf(page, 'manage');
  expect(corner.x + corner.width).toBeCloseTo(960, 0);
  expect(corner.y + corner.height).toBeCloseTo(540, 0);

  await button(page, 'Move Run the park').focus();
  await page.keyboard.press('ArrowLeft');
  expect((await boxOf(page, 'manage')).x).toBeLessThan(corner.x);
  await button(page, 'Panels').click();
  await expect(page.getByRole('combobox', { name: 'Place of Run the park' })).toHaveValue(
    'Where you put it',
  );
  await button(page, 'Put everything back').click();
  await button(page, 'Done').click();
  expect((await boxOf(page, 'manage')).x).toBeLessThan(20);
});

test('every dialog is as wide as the others, with a cross and buttons in sight', async ({
  page,
}) => {
  await startPark(page);
  const widths = new Set<number>();
  for (const name of ['Settings', 'Panels', 'Staff', 'Loans', 'News', 'Buy land', 'My park']) {
    await button(page, name).click();
    const dialog = page.getByRole('dialog');
    const [box, cross, footer] = await Promise.all([
      dialog.boundingBox(),
      dialog.getByRole('button', { name: 'Close', exact: true }).boundingBox(),
      dialog.locator('.modal-footer').boundingBox(),
    ]);
    if (!box || !cross || !footer) throw new Error(`${name} is not complete`);
    widths.add(Math.round(box.width));
    expect.soft(box.x + box.width - cross.x - cross.width, name).toBeLessThan(24);
    expect.soft(cross.y - box.y, name).toBeLessThan(24);
    expect.soft(footer.y + footer.height, name).toBeLessThanOrEqual(540);
    // The title and the buttons stay when the rest scrolls.
    await dialog.locator('.modal-body').evaluate((body) => body.scrollTo(0, 1e6));
    expect.soft(await dialog.locator('.modal-footer').boundingBox(), name).toEqual(footer);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toHaveCount(0);
  }
  expect([...widths]).toHaveLength(1);
});

test('ten parks can be kept, each in local storage, and one must go before the next', async ({
  page,
}) => {
  const park = await busyPark();
  await startPark(page, 'First');
  await button(page, 'First').click();
  await button(page, 'Save now').click();
  await expect(page.getByRole('dialog')).toContainText('Your park is saved.');
  await button(page, 'Done').click();
  const kept = () =>
    page.evaluate(
      () => Object.keys(localStorage).filter((key) => key.startsWith('twistopia-park-')).length,
    );
  expect(await kept()).toBe(1);
  for (let index = 2; index <= 10; index++) {
    await seedPark(page, { ...park, id: `park-${index}` }, `Park ${index}`);
  }
  await expect(page.getByTestId('slots')).toHaveText('10 of 10 saved');
  for (const name of ['New park', 'Challenges', 'Import a park']) {
    await expect(button(page, name)).toBeDisabled();
  }
  // A park from an earlier version moves to local storage when it is saved.
  await button(page, 'Load Park 7').click();
  await button(page, 'Leave').click();
  await expect(page.getByTestId('slots')).toHaveText('10 of 10 saved');
  expect(await kept()).toBe(2);
  await button(page, 'Delete First').click();
  await button(page, 'Delete park').click();
  await expect(page.getByTestId('slots')).toHaveText('9 of 10 saved');
  await expect(button(page, 'New park')).toBeEnabled();
  expect(await kept()).toBe(1);
});
