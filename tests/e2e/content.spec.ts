import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { button, buildAt, continuePark, hud, startPark, watchForProblems } from './helpers.ts';

/** Leaves for the title screen, which saves the park, and opens it again. */
async function leaveAndReturn(page: Page): Promise<void> {
  await button(page, 'Leave').click();
  await continuePark(page);
}

const press = async (page: Page, key: string, times: number) => {
  for (let count = 0; count < times; count++) await page.keyboard.press(key);
};

test('marks a pirate zone, which is saved, undone and cleared', async ({ page }) => {
  const problems = watchForProblems(page);
  await startPark(page);
  const mark = async (name: RegExp) => {
    await button(page, 'Zones').click();
    await button(page, name).click();
    await page.keyboard.press('Shift+Enter');
    await press(page, 'ArrowRight', 3);
    await press(page, 'ArrowDown', 2);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    // Back to the corner that it began at.
    await press(page, 'ArrowLeft', 3);
    await press(page, 'ArrowUp', 2);
  };
  // The game says what is under the cursor each time that it moves.
  const expectZone = (count: number) =>
    expect(async () => {
      await press(page, 'ArrowRight', 1);
      await press(page, 'ArrowLeft', 1);
      await expect(
        page.getByTestId('cursor').filter({ hasText: /in the Pirate zone/ }),
      ).toHaveCount(count, { timeout: 300 });
    }).toPass();
  await mark(/^Pirate zone/);
  await expectZone(1);
  await button(page, 'Undo').click();
  await expectZone(0);
  await button(page, 'Redo').click();
  await expectZone(1);

  await leaveAndReturn(page);
  await expectZone(1);
  await mark(/^Clear zone/);
  await expectZone(0);
  expect(problems).toEqual([]);
});

test('carries food and a hat from Stalls, keeps them in a save, and finishes both', async ({
  page,
}) => {
  await startPark(page);
  const place = async (name: RegExp, aim: () => Promise<void>) => {
    await button(page, 'Stalls').click();
    await button(page, name).click();
    await aim();
    await expect(page.getByTestId('placement')).toHaveClass('allowed');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
  };
  const take = async (stall: RegExp) => {
    await page.keyboard.press('Enter');
    await page
      .getByRole('region', { name: stall })
      .getByRole('button', { name: 'Walk here' })
      .click();
    await button(page, /^Take .* from/).click();
  };
  const carried = page.locator('.carried');
  // Both face the path from the gate, where the Avatar stands.
  await place(/^Doughnut/, async () => {
    await press(page, 'ArrowRight', 4);
    await press(page, 'ArrowDown', 3);
  });
  await take(/^Doughnut/);
  await expect(carried).toContainText(/doughnut/i);
  await page.keyboard.press('v');
  await place(/^Hat Stand/, async () => {
    await press(page, 'r', 3);
    await press(page, 'ArrowRight', 1);
    await press(page, 'ArrowDown', 5);
  });
  await take(/^Hat Stand/);
  await expect(carried).toContainText(/hat/i);

  await leaveAndReturn(page);
  await page.keyboard.press('v');
  await expect(hud(page)).toHaveAttribute('data-view', 'explore');
  await expect(carried).toContainText(/doughnut/i);
  await expect(carried).toContainText(/hat/i);
  // The hat is the newest, so it goes first.
  await expect(async () => {
    await page.keyboard.press('x');
    await expect(carried).not.toContainText(/hat/i, { timeout: 500 });
  }).toPass();
  await expect(carried).toContainText(/doughnut/i);
  await expect(async () => {
    await page.keyboard.press('f');
    await expect(carried).toHaveCount(0, { timeout: 200 });
  }).toPass();
});

test('draws a new route for the Monorail, within its limits', async ({ page }) => {
  await startPark(page);
  await button(page, 'Rides').click();
  await page
    .locator('.catalogue')
    .getByRole('button', { name: /^Monorail/ })
    .click();
  await buildAt(page, { x: 28, z: 46 });
  const panel = page.getByRole('region', { name: 'Monorail', exact: true });
  await panel.getByRole('button', { name: 'Edit route' }).click();
  const editor = page.getByRole('region', { name: 'Route of Monorail' });
  const usual = await editor.getByText(/ m of /).textContent();
  // One corner on top of the station cannot work, and the reason is shown.
  await editor.getByRole('button', { name: 'Start again' }).click();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('route')).toHaveClass('refusal');
  await expect(editor.getByRole('button', { name: /^Finish/ })).toBeDisabled();
  await editor.getByRole('button', { name: /^Remove last corner/ }).click();
  await editor.getByRole('button', { name: 'Usual route' }).click();
  await expect(page.getByTestId('route')).toHaveClass('allowed');
  await expect(editor).toContainText(usual ?? 'no length');
  await editor.getByRole('button', { name: /^Finish/ }).click();
  await expect(panel).toBeVisible();
});
