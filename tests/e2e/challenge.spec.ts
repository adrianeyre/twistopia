import { expect, test } from '@playwright/test';
import { button, continuePark, hud, watchForProblems } from './helpers.ts';
import { nearlyWonChallenge, seedPark } from './parks.ts';

test('a scenario shows its goals first, then its progress, and can be started again', async ({
  page,
}) => {
  const problems = watchForProblems(page);
  await page.goto('/');
  await button(page, 'Challenges').click();
  await expect(page.getByRole('button', { name: /^Choose/ })).toHaveCount(5);
  await button(page, 'Choose Empty Field').click();
  const goals = page.getByRole('dialog', { name: 'Empty Field' });
  await expect(goals).toContainText('Difficulty');
  await expect(goals).toContainText('300 Visitors');
  await button(page, 'Start Empty Field').click();
  await expect(hud(page)).toHaveAttribute('data-view', 'build');

  const panel = page.getByRole('region', { name: 'Goals' });
  await expect(panel).toContainText('300 Visitors');
  await expect(page.getByTestId('time-left')).toContainText('left');
  // Things that the scenario does not offer are not in the list.
  await button(page, 'Rides').click();
  await expect(button(page, /^Gallopers/)).toBeVisible();

  await page.keyboard.press('Digit3');
  await expect(page.getByTestId('date')).not.toHaveText('1 March, year 1');
  await panel.getByRole('button', { name: 'Start again' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start again' }).click();
  await expect(page.getByTestId('date')).toHaveText('1 March, year 1');
  expect(problems).toEqual([]);
});

test('winning a scenario says so, and marks it on the list', async ({ page }) => {
  test.setTimeout(150_000);
  await seedPark(page, await nearlyWonChallenge(), 'Rusty Sands');
  await page.reload();
  await continuePark(page);
  await page.keyboard.press('Digit3');
  const won = page.getByRole('dialog', { name: 'You did it!' });
  await expect(won).toBeVisible({ timeout: 60_000 });
  await won.getByRole('button', { name: 'Title screen' }).click();
  await button(page, 'Challenges').click();
  await expect(
    page.getByRole('dialog').getByRole('listitem').filter({ hasText: 'Rusty Sands' }),
  ).toContainText('Finished');
});
