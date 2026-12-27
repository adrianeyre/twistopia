import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { button, continuePark, startPark, watchForProblems } from './helpers.ts';
import { dividedPark, seedPark } from './parks.ts';

const MENUS = ['Land', 'Rides', 'Coasters', 'Stalls', 'Facilities', 'Scenery', 'Zones'];

/** Every box is the same size, and every picture arrives. */
async function checkBoxes(boxes: Locator, name: string): Promise<void> {
  await expect(boxes.first()).toBeVisible();
  const sizes = await boxes.evaluateAll((all) =>
    all.map((box) => {
      const { width, height } = box.getBoundingClientRect();
      return `${Math.round(width)} by ${Math.round(height)}`;
    }),
  );
  expect([...new Set(sizes)], name).toHaveLength(1);
  // Pictures wait until they are nearly in sight.
  for (const box of await boxes.all()) {
    await box.scrollIntoViewIfNeeded();
    const picture = box.locator('img');
    await expect
      .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(800);
  }
}

const sizes = [
  { width: 1280, height: 800 },
  { width: 960, height: 540 },
  { width: 480, height: 800 },
];
for (const size of sizes) {
  test(`every menu shows pictures in equal boxes, ${size.width} pixels wide`, async ({ page }) => {
    test.setTimeout(180_000);
    const problems = watchForProblems(page);
    await page.setViewportSize(size);
    await startPark(page);
    for (const name of MENUS) {
      await button(page, name).click();
      await checkBoxes(page.locator('.catalogue .choice'), name);
      await button(page, `Close ${name.toLowerCase()}`).click();
    }
    await button(page, 'Staff').click();
    await checkBoxes(page.getByRole('dialog').locator('.choice'), 'Staff');
    await expect(page.getByRole('dialog').locator('.choice')).toHaveCount(22);
    expect(problems).toEqual([]);
  });
}

/** Paths in the park, by how high each tile is. */
const levels = (page: Page) =>
  page.evaluate(() =>
    Object.values(window.measured?.session.layout?.paths ?? {}).map(({ level }) => level),
  );

for (const [name, height] of [
  ['Bridge', 4],
  ['Underpass', -4],
] as const) {
  test(`takes a path across a track with the ${name} tool`, async ({ page }) => {
    await seedPark(page, await dividedPark());
    await page.goto('/?measure');
    await continuePark(page);
    // The park arrives from the Worker a moment after the page does.
    await expect.poll(async () => (await levels(page)).length).toBeGreaterThan(0);
    const before = await levels(page);
    await button(page, name).click();
    const press = async (key: string, times: number) => {
      for (let time = 0; time < times; time++) await page.keyboard.press(key);
    };
    // From the first tile that the cursor aims at, to one side of the track.
    await press('ArrowLeft', 28 - 9);
    await press('ArrowUp', 54 - 24);
    await page.keyboard.press('Shift+Enter');
    await press('ArrowRight', 6);
    await expect(page.getByTestId('placement')).toHaveClass('allowed');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await levels(page)).includes(height)).toBe(true);
    await button(page, 'Undo').click();
    await expect.poll(() => levels(page)).toEqual(before);
  });
}
