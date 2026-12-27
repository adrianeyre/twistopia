import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export const hud = (page: Page) => page.locator('.hud');
export const prompt = (page: Page) => page.locator('.bottom-bar');
export const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });

/** Collects anything that went wrong on the page. */
export function watchForProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  return problems;
}

export async function startPark(page: Page, name = 'My park', address = '/'): Promise<void> {
  await page.goto(address);
  await button(page, 'New park').click();
  await page.getByRole('textbox', { name: 'Park name' }).fill(name);
  await page.getByRole('radio', { name: /^Sandbox/ }).check();
  await page.getByRole('checkbox', { name: 'Unlimited money' }).check();
  await page.getByRole('checkbox', { name: 'Show me how to play' }).uncheck();
  await button(page, 'Start building').click();
  await expect(hud(page)).toHaveAttribute('data-view', 'build');
}

export async function startCareer(page: Page, name = 'My career'): Promise<void> {
  await page.goto('/');
  await button(page, 'New park').click();
  await page.getByRole('textbox', { name: 'Park name' }).fill(name);
  await page.getByRole('radio', { name: /^Career/ }).check();
  await page.getByRole('checkbox', { name: 'Show me how to play' }).uncheck();
  await button(page, 'Start building').click();
  await expect(hud(page)).toHaveAttribute('data-view', 'build');
}

export async function continuePark(page: Page): Promise<void> {
  await button(page, /^Continue/).click();
  await expect(hud(page)).toHaveAttribute('data-view', 'build');
}

/** Windows from a large desktop to a small phone, upright and on its side. */
const WINDOWS = [
  [1280, 800],
  [960, 540],
  [390, 844],
  [844, 390],
  [320, 568],
] as const;

/** Checks that all of a panel, and each of some parts of it, is on the screen in any window. */
export async function expectToFit(
  page: Page,
  panel: Locator,
  parts: () => Promise<readonly Locator[]>,
): Promise<void> {
  const before = page.viewportSize();
  for (const [width, height] of WINDOWS) {
    await page.setViewportSize({ width, height });
    for (const each of [panel, ...(await parts())]) {
      const name = `${width} by ${height}: ${String(each)}`;
      const box = await each.boundingBox();
      expect.soft(box, name).not.toBeNull();
      if (!box) continue;
      expect.soft(box.x, name).toBeGreaterThanOrEqual(0);
      expect.soft(box.y, name).toBeGreaterThanOrEqual(0);
      expect.soft(box.x + box.width, name).toBeLessThanOrEqual(width);
      expect.soft(box.y + box.height, name).toBeLessThanOrEqual(height);
    }
  }
  if (before) await page.setViewportSize(before);
}

/** Where the keyboard cursor starts in a new visit to a park. */
const FIRST_CURSOR = { x: 28, z: 54 };

/** Aims at a tile with the arrow keys and builds there. */
export async function buildAt(page: Page, { x, z }: { x: number; z: number }): Promise<void> {
  const [right, down] = [x - FIRST_CURSOR.x, z - FIRST_CURSOR.z];
  for (let step = 0; step < Math.abs(right); step++) {
    await page.keyboard.press(right > 0 ? 'ArrowRight' : 'ArrowLeft');
  }
  for (let step = 0; step < Math.abs(down); step++) {
    await page.keyboard.press(down > 0 ? 'ArrowDown' : 'ArrowUp');
  }
  await expect(page.getByTestId('placement')).toHaveClass('allowed');
  await page.keyboard.press('Enter');
}

/** Takes the Avatar to one thing in the park. The page must have been opened with `?measure`. */
export async function visit(page: Page, id: number): Promise<void> {
  // The park arrives a moment after its page.
  await page.waitForFunction((which) => window.measured?.session.object(which), id);
  await page.evaluate((which) => window.measured?.session.visit(which), id);
  await expect(hud(page)).toHaveAttribute('data-view', 'explore');
}
