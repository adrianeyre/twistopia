import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { button, continuePark, hud, watchForProblems } from './helpers.ts';

const guide = (page: Page) => page.getByRole('region', { name: 'Guide' });
const heading = (page: Page) => guide(page).getByRole('heading');
type Tile = readonly [x: number, z: number];

test('the whole guide works with the keyboard alone', async ({ page }) => {
  test.setTimeout(240_000);
  const problems = watchForProblems(page);
  // The cursor stays where it was from one tool to the next.
  let [x, z]: Tile = [28, 54];
  const aim = async ([toX, toZ]: Tile) => {
    for (; x < toX; x++) await page.keyboard.press('ArrowRight');
    for (; x > toX; x--) await page.keyboard.press('ArrowLeft');
    for (; z < toZ; z++) await page.keyboard.press('ArrowDown');
    for (; z > toZ; z--) await page.keyboard.press('ArrowUp');
    await expect(page.getByTestId('cursor')).toContainText(`Column ${x + 1}, row ${64 - z}`);
  };
  const line = async (from: Tile, to: Tile) => {
    await aim(from);
    await page.keyboard.press('Enter');
    await aim(to);
    await page.keyboard.press('Enter');
  };
  const press = async (name: string | RegExp) => {
    await button(page, name).first().focus();
    await page.keyboard.press('Enter');
  };

  await page.goto('/');
  await expect(button(page, 'New park')).toBeEnabled();
  await press('New park');
  await expect(page.getByRole('checkbox', { name: 'Show me how to play' })).toBeChecked();
  await press('Start building');

  await expect(heading(page)).toHaveText('Lay a path');
  await press('Path');
  await line([32, 60], [32, 50]);
  await expect(heading(page)).toHaveText('Build a Ride');
  await press('Rides');
  await press(/^Gallopers/);
  await page.keyboard.press('KeyR');
  await aim([28, 52]);
  await expect(page.getByTestId('placement')).toHaveClass('allowed');
  await page.keyboard.press('Enter');
  await expect(heading(page)).toHaveText('Join it to the path');
  await press('Queue line');
  await line([31, 53], [31, 53]);
  await press('Path');
  await line([31, 51], [31, 51]);
  await expect(heading(page)).toHaveText('Open the Ride');
  await press('Select');
  await aim([28, 52]);
  await page.keyboard.press('Enter');
  const panel = page.getByRole('region', { name: 'Gallopers' });
  await panel.getByRole('button', { name: 'Open', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(heading(page)).toHaveText('Open the park');
  await press('Open park');
  await expect(heading(page)).toHaveText('Build a Stall');
  await press('Stalls');
  await press(/^Ice Cream/);
  await aim([31, 58]);
  await expect(page.getByTestId('placement')).toHaveClass('allowed');
  await page.keyboard.press('Enter');
  await expect(heading(page)).toHaveText('Walk into your park');
  await page.keyboard.press('KeyV');
  await expect(heading(page)).toHaveText('Go to your Ride');
  // The path runs straight from the gate to the queue line.
  await page.keyboard.down('KeyW');
  await expect(page.locator('.bottom-bar')).toContainText('Queue for Gallopers', {
    timeout: 30_000,
  });
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyE');
  await expect(heading(page)).toHaveText('Wait for your turn');
  await expect(heading(page)).toHaveText('You know how to run a park', { timeout: 90_000 });
  await press('Close the guide');
  await expect(guide(page)).toBeHidden();
  expect(problems).toEqual([]);
});

test('the building steps of the guide work with the mouse', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/?measure');
  await button(page, 'New park').click();
  await button(page, 'Start building').click();
  await expect(heading(page)).toHaveText('Lay a path');
  await page.waitForFunction(() => window.measured?.session.view !== undefined);
  // Looks straight down, so that no panel is in the way of the tiles.
  await page.evaluate(() => {
    const { camera } = window.measured?.session.build ?? {};
    if (camera) camera.goal = { ...camera.goal, x: -26, z: 66, yaw: 0, tilt: 1.4, distance: 95 };
  });
  await page.waitForTimeout(800);
  const placeOf = ([x, z]: Tile) =>
    page.evaluate(
      ([column, row]) => {
        const { camera, gl } = window.measured as NonNullable<typeof window.measured>;
        const at = camera.position.clone().set((column - 31.5) * 3, 0, (row - 31.5) * 3);
        at.project(camera);
        const { width, height } = gl.domElement.getBoundingClientRect();
        return [((at.x + 1) / 2) * width, ((1 - at.y) / 2) * height] as const;
      },
      [x, z] as const,
    );
  const drag = async (from: Tile, to: Tile) => {
    await page.mouse.move(...(await placeOf(from)));
    await page.mouse.down();
    await page.mouse.move(...(await placeOf(to)), { steps: 8 });
    await page.mouse.up();
  };
  await button(page, 'Path').click();
  await drag([32, 60], [32, 50]);
  await expect(heading(page)).toHaveText('Build a Ride');
  await button(page, 'Rides').click();
  await button(page, /^Gallopers/).click();
  await button(page, /^Rotate/).click();
  await page.mouse.move(...(await placeOf([28, 52])));
  await expect(page.getByTestId('placement')).toHaveClass('allowed');
  await page.mouse.down();
  await page.mouse.up();
  await expect(heading(page)).toHaveText('Join it to the path');
  await button(page, 'Queue line').click();
  await drag([31, 53], [31, 53]);
  await button(page, 'Path').click();
  await drag([31, 51], [31, 51]);
  await expect(heading(page)).toHaveText('Open the Ride');
});

test('the guide can be skipped, stays away, and starts again from the settings', async ({
  page,
}) => {
  await page.goto('/');
  await button(page, 'New park').click();
  await button(page, 'Start building').click();
  await button(page, 'Skip the guide').click();
  await expect(guide(page)).toBeHidden();
  await button(page, 'Leave').click();
  await button(page, 'New park').click();
  await expect(page.getByRole('checkbox', { name: 'Show me how to play' })).not.toBeChecked();
  await page.keyboard.press('Escape');
  await continuePark(page);
  await button(page, 'Settings').click();
  await button(page, 'Start the guide').click();
  await expect(heading(page)).toHaveText('Lay a path');
  await expect(hud(page)).toHaveAttribute('data-view', 'build');
});

test('the credits open and close with the keyboard alone', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Credits').focus();
  await page.keyboard.press('Enter');
  const credits = page.getByRole('dialog', { name: 'Credits' });
  await expect(credits).toContainText('three');
  await page.keyboard.press('Escape');
  await expect(credits).toBeHidden();
  await expect(button(page, 'Credits')).toBeFocused();
});
