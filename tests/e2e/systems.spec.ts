import { expect, test } from '@playwright/test';
import {
  button,
  buildAt,
  continuePark,
  startCareer,
  startPark,
  watchForProblems,
} from './helpers.ts';
import { busyPark, failingCareer, seedPark } from './parks.ts';

test('a Career starts small, and research unlocks the rest', async ({ page }) => {
  const problems = watchForProblems(page);
  await startCareer(page);
  await button(page, 'Rides').click();
  const galleon = button(page, /^Pirate Galleon/);
  await expect(galleon).toBeDisabled();
  await expect(galleon).toContainText('Locked');
  await expect(galleon).toContainText(/Research/);
  await button(page, 'Close rides').click();

  await button(page, 'Research').click();
  const dialog = page.getByRole('dialog', { name: 'Research' });
  await dialog.getByRole('slider', { name: 'Monthly budget' }).fill('60000');
  await expect(dialog).toContainText('£600 a month');
  const first = dialog.getByRole('button', { name: /^Research / }).first();
  const name = ((await first.getAttribute('aria-label')) ?? '').replace('Research ', '');
  await first.click();
  await expect(dialog.getByRole('button', { name: `Researching ${name}` })).toBeVisible();
  await expect(dialog).toContainText(/about \d+ months? at this budget/);
  await button(page, 'Done').click();
  expect(problems).toEqual([]);
});

test('shows what a loan costs before it is taken, and repays it early', async ({ page }) => {
  await startCareer(page);
  const money = button(page, /^Money:/);
  await expect(money).toContainText('£12,000');
  await button(page, 'Loans').click();
  const dialog = page.getByRole('dialog', { name: 'Loans' });
  await dialog.getByRole('slider', { name: 'Amount' }).fill('500000');
  await expect(page.getByTestId('loan-cost')).toContainText('pay £50 interest each month');
  await button(page, 'Borrow £5,000').click();
  await expect(dialog.getByText('£5,000', { exact: true }).first()).toBeVisible();
  await expect(money).toContainText('£17,000');
  await button(page, 'Repay £5,000').click();
  await expect(money).toContainText('£12,000');
});

test('hires and dismisses staff, and gives them an area', async ({ page }) => {
  await startPark(page);
  await button(page, 'Staff').click();
  for (const somebody of ['a mechanic', 'a cleaner', 'Barnaby Bear']) {
    await button(page, new RegExp(`^Hire ${somebody}`)).click();
  }
  await button(page, 'Dismiss Barnaby Bear 3').click();
  await expect(button(page, 'Dismiss Barnaby Bear 3')).toHaveCount(0);
  await button(page, 'Show Cleaner 2').click();
  const panel = page.getByRole('region', { name: 'Cleaner 2' });
  await expect(panel).toContainText('The whole park');
  await button(page, 'Choose an area').click();
  await page.mouse.move(400, 260);
  await page.mouse.down();
  await page.mouse.move(520, 320, { steps: 5 });
  await page.mouse.up();
  await expect(panel).toContainText(/\d+ by \d+ tiles/);
  await button(page, 'Whole park').click();
  await expect(panel).toContainText('The whole park');
});

test('shapes the land, floods it, and undoes both', async ({ page }) => {
  await startPark(page);
  await button(page, 'Land').click();
  await button(page, /^Raise land/).click();
  await page.mouse.move(560, 250);
  await page.mouse.down();
  await page.mouse.move(640, 290, { steps: 5 });
  await expect(page.getByTestId('placement')).toHaveClass('allowed');
  await expect(page.getByTestId('placement')).toContainText('£');
  await page.mouse.up();
  await expect(button(page, 'Undo')).toBeEnabled();
  await button(page, 'Undo').click();
  await expect(button(page, 'Undo')).toBeDisabled();

  await button(page, 'Land').click();
  await button(page, /^Add a lake/).click();
  await page.mouse.move(561, 251);
  await page.mouse.click(560, 250);
  await expect(button(page, 'Undo')).toBeEnabled();
  // Nothing can be built on a lake, and the reason is shown.
  await button(page, 'Facilities').click();
  await button(page, /^Bench/).click();
  await page.mouse.move(561, 251);
  await expect(page.getByTestId('placement')).toHaveClass('refusal');
  await expect(page.getByTestId('placement')).toContainText(/lake|water/i);
});

test('places a row of trees in one drag, and undoes them together', async ({ page }) => {
  await startPark(page);
  await button(page, 'Scenery').click();
  // Zones that share it list it again.
  await button(page, /^Pine Tree/)
    .first()
    .click();
  await page.mouse.move(520, 220);
  await page.mouse.down();
  await page.mouse.move(700, 220, { steps: 8 });
  await expect(page.getByTestId('placement')).toHaveClass('allowed');
  await page.mouse.up();
  await expect(button(page, 'Undo')).toBeEnabled();
  await button(page, 'Undo').click();
  await expect(button(page, 'Undo')).toBeDisabled();
});

test('shows stock, sales and the queue, and restocks a Stall', async ({ page }) => {
  await startPark(page);
  await button(page, 'Stalls').click();
  await button(page, /^Ice Cream/).click();
  await buildAt(page, { x: 30, z: 58 });
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  const panel = page.getByRole('region', { name: /Ice Cream/ });
  await expect(panel).toContainText('In stock');
  await expect(panel).toContainText('Profit');
  await expect(button(page, 'Fully stocked')).toBeDisabled();
  await panel.getByRole('slider', { name: 'Stock level' }).fill('200');
  await button(page, /^Restock now for £/).click();
  await expect(button(page, 'Fully stocked')).toBeDisabled();
});

test('shows how Rides, Visitors and the weather are doing', async ({ page }) => {
  await seedPark(page, await busyPark());
  await continuePark(page);
  await expect(page.getByTestId('weather')).toContainText(/Sunny|Cloudy|Rainy/);
  await expect(page.getByTestId('weather')).toContainText(/tomorrow|in \d+ days/);
  await button(page, 'Visitors').click();
  const dialog = page.getByRole('dialog', { name: 'Visitors' });
  await expect(dialog).toContainText('Average happiness');
  await expect(dialog.getByRole('listitem').first()).toBeVisible();
});

test('a Career that runs out of money can go back to an earlier month', async ({ page }) => {
  const { park, checkpoint } = await failingCareer();
  await seedPark(page, checkpoint, 'Test career', 'career');
  await seedPark(page, park, 'Test career');
  await continuePark(page);
  await expect(page.getByRole('alert')).toContainText('The park closes within a month');
  // Nothing new can be bought.
  await button(page, 'Path').click();
  await page.mouse.move(480, 200);
  await expect(page.getByTestId('placement')).toContainText('below zero');
  await page.keyboard.press('Escape');
  await button(page, 'Very fast').click();
  const dialog = page.getByRole('dialog', { name: 'Your park has closed' });
  await expect(dialog).toBeVisible({ timeout: 40_000 });
  await dialog.getByRole('button', { name: /^Go back to/ }).click();
  await expect(dialog).toBeHidden();
  await expect(button(page, /^Money:/)).toContainText('£12,000');
});

test('saves a Coaster as a Blueprint, builds it in another park, renames it and deletes it', async ({
  page,
}) => {
  await startPark(page);
  await button(page, 'Coasters').click();
  await page
    .locator('.catalogue')
    .getByRole('button', { name: /^Timber Fang/ })
    .click();
  await buildAt(page, { x: 34, z: 16 });
  const panel = page.getByRole('region', { name: 'Timber Fang' });
  await panel.getByRole('button', { name: 'Save as a Blueprint' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(/Size\d+ × \d+ tiles/);
  await dialog.getByRole('textbox', { name: 'Blueprint name' }).fill('My Fang');
  await dialog.getByRole('button', { name: 'Save Blueprint' }).click();
  await expect(dialog).toHaveCount(0);

  await startPark(page, 'Second park');
  await button(page, 'Coasters').click();
  const catalogue = page.locator('.catalogue');
  await expect(catalogue.getByRole('button', { name: /^My Fang/ })).toContainText(/£.*tiles/);
  await catalogue.getByRole('button', { name: 'Rename My Fang' }).click();
  await dialog.getByRole('textbox', { name: 'Blueprint name' }).fill('Your Fang');
  await dialog.getByRole('button', { name: 'Rename' }).click();
  await catalogue.getByRole('button', { name: /^Your Fang/ }).click();
  await buildAt(page, { x: 34, z: 16 });
  await expect(page.getByRole('region', { name: 'Your Fang' })).toBeVisible();

  await button(page, 'Coasters').click();
  await catalogue.getByRole('button', { name: 'Delete Your Fang' }).click();
  await dialog.getByRole('button', { name: 'Delete Blueprint' }).click();
  await expect(catalogue.getByRole('button', { name: /^Your Fang/ })).toHaveCount(0);
  // The one that was built from it stays.
  await expect(page.getByRole('region', { name: 'Your Fang' })).toBeVisible();
});
