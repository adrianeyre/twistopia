import { expect, test } from '@playwright/test';
import { button, buildAt, continuePark, hud, prompt, watchForProblems } from './helpers.ts';
import { prepareSubjects, seedPark } from './parks.ts';

/**
 * Places every Ride and Blueprint in the game from the build menu, then rides it as the Avatar.
 * New definitions are found by themselves, so there is nothing to add here. `pnpm run test:rides`
 * runs this, and `RIDE="Grand Wheel"` before it tries only that one. `pnpm run check` has a faster version that needs no browser.
 */
test('every Ride can be placed, opened and ridden @rides', async ({ page }) => {
  const only = process.env['RIDE'];
  const all = await prepareSubjects();
  expect(all.length).toBeGreaterThanOrEqual(200);
  const subjects = all.filter(({ name }) => !only || name === only);
  expect(subjects.length).toBeGreaterThan(0);
  test.setTimeout(subjects.length * 240_000);

  // One that fails must not hide the others, because this takes a long time.
  const failures: string[] = [];
  for (const { name, isCoaster, isWalkThrough, aim, rotation, park } of subjects) {
    const ride = test.step(name, async () => {
      const problems = watchForProblems(page);
      await seedPark(page, park);
      await continuePark(page);

      await button(page, isCoaster ? 'Coasters' : 'Rides').click();
      await page
        .locator('.catalogue')
        .getByRole('button', { name: new RegExp(`^${name}`) })
        .click();
      for (let turn = 0; turn < rotation; turn++) await page.keyboard.press('r');
      await buildAt(page, aim);
      const panel = page.getByRole('region', { name });
      await expect(panel).toBeVisible();
      await expect(panel.locator('.warning')).toHaveCount(0);

      await button(page, 'Very fast').click();
      if (isCoaster) {
        await panel.getByRole('button', { name: 'Test run' }).click();
        await expect(page.getByTestId('test-result')).toContainText('Passed', { timeout: 120_000 });
      }
      await panel.getByRole('button', { name: 'Open', exact: true }).click();
      await expect(panel.getByRole('button', { name: 'Close', exact: true })).toHaveCount(2);

      await panel.getByRole('button', { name: 'Walk here' }).click();
      await expect(prompt(page)).toContainText(`Queue for ${name}`);
      await page.keyboard.press('e');
      await expect(hud(page)).toHaveAttribute('data-activity', 'riding', { timeout: 60_000 });
      await expect(prompt(page)).toContainText(
        `You are ${isWalkThrough ? 'inside' : 'riding'} ${name}`,
      );
      // The whole ride, to the exit. The Avatar stays in a walk-through until the Player leaves.
      if (isWalkThrough) await page.keyboard.press('k');
      await expect(hud(page)).toHaveAttribute('data-activity', 'walking', { timeout: 120_000 });

      // And once more, getting off part of the way round.
      await expect(prompt(page)).toContainText(/Queue for|to walk/);
      await page.keyboard.press('v');
      await panel.getByRole('button', { name: 'Walk here' }).click();
      await expect(prompt(page)).toContainText(`Queue for ${name}`);
      await page.keyboard.press('e');
      await expect(hud(page)).toHaveAttribute('data-activity', 'riding', { timeout: 60_000 });
      // From the settings this time, which works by keyboard as well.
      await page.keyboard.press('o');
      await page.getByRole('dialog').getByRole('button', { name: 'Skip ride' }).press('Enter');
      await expect(hud(page)).toHaveAttribute('data-activity', 'walking');
      expect(problems).toEqual([]);
    });
    await ride.catch((error: unknown) => failures.push(`${name}: ${String(error)}`));
  }
  expect(failures).toEqual([]);
});
