import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { button, buildAt, continuePark, startCareer, startPark, visit } from './helpers.ts';
import { busyPark, failingCareer, funfair, nearlyWonChallenge, seedPark } from './parks.ts';

/** Every menu and panel, against WCAG 2.2 level AA, and with the Tab key. */

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function checkRules(page: Page, screen: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
  const found = violations.flatMap(({ id, nodes }) =>
    nodes.map(({ html, failureSummary }) => `${id}: ${html}\n${failureSummary ?? ''}`),
  );
  expect.soft(found, screen).toEqual([]);
}

/** Tab must reach every control in the open dialog, or on the page, and show where it is. */
async function checkTab(page: Page, screen: string): Promise<void> {
  const result = await page.evaluate(() => {
    const dialogs = [...document.querySelectorAll('dialog[open]')];
    const root = dialogs.at(-1) ?? document.body;
    const all = root.querySelectorAll<HTMLElement>('button, input, select, a[href], summary');
    // Tab reaches only one radio button of each group.
    const controls = [...all].filter(
      (each) =>
        each.checkVisibility({ visibilityProperty: true }) &&
        !each.matches(':disabled, [type="radio"], .view *') &&
        !each.closest('details:not([open]) > :not(summary)'),
    );
    controls.forEach((each, index) => (each.dataset['order'] = String(index)));
    (document.activeElement as HTMLElement | null)?.blur();
    return controls.length;
  });
  const seen: number[] = [];
  const unmarked: string[] = [];
  for (let press = 0; press < result * 2 + 8 && new Set(seen).size < result; press++) {
    await page.keyboard.press('Tab');
    const now = await page.evaluate(() => {
      const focused = document.activeElement as HTMLElement | null;
      if (!focused) return undefined;
      const { outlineStyle, outlineWidth } = getComputedStyle(focused);
      const isMarked = outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2;
      return { order: focused.dataset['order'], isMarked, html: focused.outerHTML.slice(0, 120) };
    });
    if (now?.order === undefined) continue;
    seen.push(Number(now.order));
    if (!now.isMarked) unmarked.push(now.html);
  }
  expect.soft(unmarked, `${screen}: focus can be seen`).toEqual([]);
  expect.soft(new Set(seen).size, `${screen}: Tab reaches every control`).toBe(result);
  // Apart from starting in the middle, the order is the order on the page.
  const steps = seen.slice(1).filter((order, index) => order < (seen[index] ?? 0));
  expect.soft(steps.length, `${screen}: the order makes sense`).toBeLessThan(2);
}

async function check(page: Page, screen: string): Promise<void> {
  await checkRules(page, screen);
  // Safari only tabs to buttons once its user has asked for that.
  if (test.info().project.name === 'chromium') await checkTab(page, screen);
}

/** Scrolls to each control, and checks that nothing covers it or cuts it off. */
async function checkReach(page: Page, screen: string): Promise<void> {
  const lost = await page.evaluate(() => {
    const root = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body;
    const lostOnes: string[] = [];
    for (const each of root.querySelectorAll<HTMLElement>('button, input, select, h2, p')) {
      if (!each.checkVisibility() || each.closest('.visually-hidden, .view')) continue;
      each.scrollIntoView({ block: 'center', inline: 'nearest' });
      const { left, right, top, width } = each.getBoundingClientRect();
      const text = `${each.tagName} ${each.textContent.slice(0, 40)}`;
      if (width === 0) continue;
      if (left < -1 || right > window.innerWidth + 1) lostOnes.push(`${text}: off the side`);
      if (each.scrollWidth > each.clientWidth + 2 && each.tagName !== 'INPUT')
        lostOnes.push(`${text}: cut off`);
      const hit = document.elementFromPoint((left + right) / 2, Math.max(top + 6, 1));
      const isReached = hit && (each.contains(hit) || hit.contains(each));
      if (each.tagName === 'BUTTON' && !isReached) lostOnes.push(`${text}: covered`);
    }
    return lostOnes;
  });
  expect.soft(lost, screen).toEqual([]);
}

const dialog = (page: Page) => page.locator('dialog[open]');

/** What the footer of the title screen opens, by the title of each dialog. */
const FOOTER = [
  [/^Version: \d+\.\d+\.\d+, changelog$/, 'Changelog'],
  ['Privacy Policy', 'Privacy Policy'],
  ['Terms and Conditions', 'Terms and Conditions'],
  ['Cookie Policy', 'Cookie Policy'],
  ['Accessibility', 'Accessibility'],
] as const;
const footer = (page: Page) => page.getByRole('contentinfo');

test('the title screen and its dialogs', async ({ page }) => {
  test.setTimeout(240_000);
  await seedPark(page, await busyPark());
  await check(page, 'title');
  for (const name of [
    'New park',
    'Challenges',
    'Settings',
    'Credits',
    'Rename Test park',
    'Delete Test park',
  ]) {
    await button(page, name).click();
    await expect(dialog(page)).toBeVisible();
    await check(page, name);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
  }
});

test('the light and dark modes, with each theme colour', async ({ page }) => {
  test.setTimeout(240_000);
  const look = () => page.evaluate(() => ({ ...document.documentElement.dataset }));
  await page.emulateMedia({ colorScheme: 'dark' });
  await seedPark(page, await busyPark());
  expect(await look()).toMatchObject({ theme: 'dark', accent: 'teal' });
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(look).toMatchObject({ theme: 'light' });
  for (const mode of ['Light', 'Dark']) {
    await button(page, 'Settings').click();
    await button(page, mode).click();
    for (const colour of ['Teal', 'Blue', 'Purple', 'Pink', 'Orange', 'Green']) {
      await button(page, colour).click();
      await checkRules(page, `settings: ${mode}, ${colour}`);
    }
    await page.keyboard.press('Escape');
    await checkRules(page, `title: ${mode}`);
  }
  // The choice is kept, and the menus of the game follow it too.
  await page.reload();
  expect(await look()).toMatchObject({ theme: 'dark', accent: 'green' });
  await continuePark(page);
  await checkRules(page, 'build view: Dark');
  for (const name of ['Rides', 'Money', 'Staff', 'Visitors']) {
    const opener = button(page, name);
    if ((await opener.count()) === 0) continue;
    await opener.click();
    await checkRules(page, `${name}: Dark`);
    await page.keyboard.press('Escape');
  }
});

test('each item in the footer opens a dialog, and the footer is only on the title screen', async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.goto('/');
  await expect(footer(page).getByRole('button')).toHaveCount(FOOTER.length);
  const design = footer(page).getByRole('link', { name: /^Website design/ });
  await expect(design).toHaveAttribute('href', 'https://github.com/adrianeyre/twistopia');
  await expect(design).toHaveAttribute('target', '_blank');
  for (const [item, title] of FOOTER) {
    const opener = footer(page).getByRole('button', { name: item, exact: true });
    await opener.focus();
    await page.keyboard.press('Enter');
    const opened = page.getByRole('dialog', { name: title, exact: true });
    await expect(opened).toBeVisible();
    // Reading starts at the top, and the arrow keys scroll it.
    await expect(opened.getByRole('region')).toBeFocused();
    if (title === 'Changelog') await expect(opened).toContainText('0.1.0 (2026-12-27)');
    await check(page, title);
    // The cross does the same.
    await opened.getByRole('button', { name: 'Close', exact: true }).last().click();
    await expect(opened).toHaveCount(0);
    await expect(opener).toBeFocused();
  }
  await startPark(page);
  await expect(footer(page)).toHaveCount(0);
  await page.keyboard.press('KeyV');
  await expect(footer(page)).toHaveCount(0);
  await page.keyboard.press('KeyV');
  await button(page, 'Leave').click();
  await expect(footer(page)).toBeVisible();
});

test('the title screen works in small windows, and its footer covers nothing', async ({ page }) => {
  test.setTimeout(240_000);
  await seedPark(page, await busyPark());
  for (const [width, height] of [
    [1280, 800],
    [960, 540],
    [390, 844],
    // What a window of 1280 by 1024 has left at 400% zoom.
    [320, 256],
  ] as const) {
    const size = `${width} by ${height}`;
    await page.setViewportSize({ width, height });
    await expect(button(page, 'Credits')).toBeAttached();
    const found = await page.evaluate(async () => {
      const bar = document.querySelector('footer');
      const { bottom = 0 } = bar?.getBoundingClientRect() ?? {};
      const small: string[] = [];
      const covered: string[] = [];
      for (const each of document.querySelectorAll<HTMLElement>('.title button')) {
        each.focus();
        // Safari scrolls to it a moment later.
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const { left, top, bottom: end, width, height } = each.getBoundingClientRect();
        if (width < 24 || height < 24) small.push(each.textContent);
        // Level AA asks that some of it can be seen (2.4.11). The edge of the window may cut it.
        const isSeen = [top + 3, (top + end) / 2, end - 3].some((y) =>
          each.contains(document.elementFromPoint(left + width / 2, y)),
        );
        if (!isSeen) covered.push(each.textContent);
      }
      return { bottom, small, covered, wide: document.querySelector('.title')?.scrollWidth ?? 0 };
    });
    expect.soft(found.small, `${size}: buttons are at least 24 pixels`).toEqual([]);
    expect.soft(found.covered, `${size}: whatever has the focus can be seen`).toEqual([]);
    expect.soft(found.wide, `${size}: nothing scrolls sideways`).toBeLessThanOrEqual(width);
    // Where there is little height, it goes to the end of the page instead.
    if (height > 416) expect.soft(found.bottom, `${size}: the footer`).toBeCloseTo(height, 0);
    await checkReach(page, size);
    for (const [item] of FOOTER) {
      await button(page, item).click();
      await expect(dialog(page)).toBeVisible();
      await checkReach(page, `${size}: ${String(item)}`);
      await page.keyboard.press('Escape');
    }
    await checkRules(page, size);
  }
});

test('the menus and dialogs of build view', async ({ page }) => {
  test.setTimeout(240_000);
  await startCareer(page);
  await check(page, 'build view');
  for (const name of ['Land', 'Rides', 'Coasters', 'Stalls', 'Facilities', 'Scenery', 'Zones']) {
    await button(page, name).click();
    await check(page, name);
  }
  await button(page, 'Path').click();
  await page.keyboard.press('ArrowRight');
  await check(page, 'laying a path');
  await page.keyboard.press('Escape');
  await button(page, 'Staff').click();
  await button(page, /^Hire a cleaner/).click();
  await button(page, 'Done').click();
  await button(page, 'Loans').click();
  await button(page, /^Borrow/).click();
  await button(page, 'Done').click();
  for (const name of [
    'Visitors',
    'Staff',
    'Research',
    'Loans',
    'Events',
    'News',
    'Panels',
    'Settings',
    /^Money:/,
  ]) {
    await button(page, name).click();
    await expect(dialog(page)).toBeVisible();
    await check(page, String(name));
    await page.keyboard.press('Escape');
  }
  await button(page, 'My career').click();
  await check(page, 'Your park');
  await page.keyboard.press('Escape');
  await button(page, 'Settings').click();
  await button(page, 'Start the guide').click();
  await expect(page.getByRole('region', { name: 'Guide' })).toBeVisible();
  await check(page, 'guide');
});

test('the panels of whatever is selected', async ({ page }) => {
  test.setTimeout(240_000);
  await seedPark(page, await busyPark());
  await page.goto('/?measure');
  await continuePark(page);
  // Visitors can only be clicked on in the 3D view. The first number about each one is its ID.
  await page.waitForFunction(() => (window.measured?.session.view?.visitorCount ?? 0) > 0);
  await page.evaluate(() => {
    const { session } = window.measured as NonNullable<typeof window.measured>;
    session.select({ kind: 'visitor', id: session.view?.visitors[0] ?? 0 });
  });
  await expect(page.locator('.side')).toContainText(/happiness/i);
  await check(page, 'Visitor');
  await button(page, 'Staff').click();
  await button(page, /^Hire a mechanic/).click();
  await button(page, /^Show Mechanic/)
    .first()
    .click();
  await check(page, 'staff');

  await startPark(page, 'Panels');
  await button(page, 'Coasters').click();
  await page
    .locator('.catalogue')
    .getByRole('button', { name: /^Timber Fang/ })
    .click();
  await buildAt(page, { x: 34, z: 16 });
  const panel = page.getByRole('region', { name: 'Timber Fang' });
  await expect(panel).toBeVisible();
  await check(page, 'Coaster');
  await button(page, 'Save as a Blueprint').click();
  await check(page, 'Save as a Blueprint');
  await button(page, 'Save Blueprint').click();
  await expect(dialog(page)).toHaveCount(0);
  await button(page, 'Coasters').click();
  for (const action of ['Rename', 'Delete']) {
    await button(page, `${action} Timber Fang`).click();
    await check(page, `${action} a Blueprint`);
    await page.keyboard.press('Escape');
  }
  await button(page, 'Close coasters').click();
  await panel.getByRole('button', { name: 'Edit track' }).click();
  await check(page, 'track editor');

  for (const [menu, name, item] of [
    ['Rides', 'Monorail', /^Monorail/],
    ['Stalls', 'Ice Cream', /^Ice Cream/],
    ['Facilities', 'Bench', /^Bench/],
  ] as const) {
    await startPark(page, `With ${name}`);
    await button(page, menu).click();
    await button(page, item).first().click();
    await buildAt(page, { x: 28, z: 50 });
    await expect(button(page, 'Undo')).toBeEnabled();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Enter');
    await expect(page.locator('.side')).toBeVisible();
    await check(page, name);
    if (menu === 'Rides') {
      await button(page, 'Edit route').click();
      await check(page, 'route editor');
    }
  }
});

test('photo mode, games and pictures of a ride', async ({ page }) => {
  test.setTimeout(300_000);
  const { park, ids } = await funfair();
  await seedPark(page, park);
  await page.goto('/?measure');
  await continuePark(page);
  await button(page, /^Photo/).click();
  await check(page, 'photo mode');
  await page.keyboard.press('Escape');
  await visit(page, ids.gallery);
  await button(page, /^Play Shooting Gallery/).click();
  await check(page, 'the rules of a game');
  await dialog(page).getByRole('checkbox', { name: 'Gentle games' }).check();
  await button(page, 'Play').click();
  await expect(page.getByTestId('field')).toBeVisible();
  await check(page, 'a game');
  for (let cork = 0; cork < 20; cork++) await button(page, 'Fire').click();
  await expect(page.getByTestId('result')).toBeVisible();
  await check(page, 'the result of a game');
  await button(page, 'Leave').last().click();

  await visit(page, ids.dodgems);
  await expect(page.locator('.bottom-bar')).toContainText('Queue for Dodgems');
  await page.keyboard.press('e');
  await expect(page.getByTestId('bumps')).toBeVisible({ timeout: 90_000 });
  await check(page, 'the Dodgems');
  await page.keyboard.down('w');
  await expect(page.getByTestId('ride-pictures')).toBeVisible({ timeout: 120_000 });
  await page.keyboard.up('w');
  await button(page, 'Look at them').click();
  await check(page, 'pictures of a ride');
});

test('explore view, and the ends of a park', async ({ page }) => {
  test.setTimeout(240_000);
  await startPark(page);
  await page.keyboard.press('KeyV');
  await expect(page.locator('.bottom-bar')).toContainText('to walk');
  await check(page, 'explore view');

  await seedPark(page, await nearlyWonChallenge(), 'Rusty Sands');
  await continuePark(page);
  // Checking takes a while, and the park must not be won before it is done.
  await button(page, 'Pause').click();
  await check(page, 'challenge');
  await button(page, 'Very fast').click();
  await expect(dialog(page)).toBeVisible({ timeout: 90_000 });
  await check(page, 'won');

  await seedPark(page, (await failingCareer()).park, 'Test career');
  await button(page, 'Load Test career').click();
  await expect(page.getByRole('alert')).toContainText('The park closes');
  await button(page, 'Pause').click();
  await check(page, 'debt');
  await button(page, 'Very fast').click();
  await expect(dialog(page)).toBeVisible({ timeout: 40_000 });
  await check(page, 'failed');
});

test('text at twice the size loses nothing', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await button(page, 'Settings').click();
  await button(page, '200%').click();
  await expect(page.locator('html')).toHaveCSS('font-size', '32px');

  await checkReach(page, 'Settings');
  await page.keyboard.press('Escape');
  await checkReach(page, 'title');
  for (const name of ['New park', 'Challenges', 'Credits', ...FOOTER.map(([item]) => item)]) {
    await button(page, name).click();
    await expect(dialog(page)).toBeVisible();
    await checkReach(page, String(name));
    await page.keyboard.press('Escape');
  }
  await startPark(page);
  await checkReach(page, 'build view');
  for (const name of ['Land', 'Rides', 'Coasters']) {
    await button(page, name).click();
    await checkReach(page, name);
  }
  await button(page, 'Close coasters').click();
  for (const name of [
    'Visitors',
    'Staff',
    'Research',
    'Loans',
    'Events',
    'News',
    'Panels',
    /^Money:/,
  ]) {
    await button(page, name).click();
    await expect(dialog(page)).toBeVisible();
    await checkReach(page, String(name));
    await page.keyboard.press('Escape');
  }
  await button(page, 'Stalls').click();
  await button(page, /^Ice Cream/).click();
  await buildAt(page, { x: 30, z: 58 });
  await expect(button(page, 'Undo')).toBeEnabled();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  await expect(page.locator('.side')).toBeVisible();
  await checkReach(page, 'Stall');
  await page.keyboard.press('KeyV');
  await checkReach(page, 'explore view');
});

test('the rest: a scenario, reminders, riding and trouble', async ({ page }) => {
  test.setTimeout(400_000);
  await page.goto('/');
  await button(page, 'Challenges').click();
  await button(page, /^Choose Empty/).click();
  await check(page, 'one scenario');
  await button(page, /^Start Empty/).click();
  await button(page, 'Start again').click();
  await check(page, 'Start again?');
  await page.keyboard.press('Escape');
  await button(page, 'Rides').click();
  await button(page, /^Gallopers/).click();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('placement')).toBeVisible();
  await check(page, 'placing a Ride');

  // The browser takes the graphics card away.
  await page.locator('.view canvas').evaluate((canvas: HTMLCanvasElement) => {
    canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  });
  await expect(dialog(page)).toContainText('has been saved');
  await check(page, 'graphics lost');
  await button(page, 'Draw the park again').click();

  // A reminder to export, some days later.
  await button(page, 'Leave').click();
  await expect(button(page, /^Continue/)).toBeVisible();
  await page.evaluate(() => {
    const since = Date.now() - 4 * 24 * 60 * 60 * 1000;
    localStorage.setItem('twistopia-backups', JSON.stringify({ state: { since }, version: 1 }));
  });
  await page.reload();
  await expect(page.getByRole('region', { name: 'Keep a copy of your park' })).toBeVisible();
  await check(page, 'reminder');

  await seedPark(page, await busyPark());
  await button(page, 'Load Test park').click();
  await expect(page.locator('.hud')).toHaveAttribute('data-view', 'build');
  for (let step = 0; step < 15; step++) await page.keyboard.press('ArrowUp');
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await button(page, 'Walk here').click();
  await expect(page.locator('.bottom-bar')).toContainText('Queue for');
  await check(page, 'beside a Ride');
  await button(page, 'Very fast').click();
  await page.keyboard.press('KeyE');
  await expect(page.locator('.hud')).toHaveAttribute('data-activity', 'riding', {
    timeout: 90_000,
  });
  await button(page, 'Pause').click();
  await check(page, 'riding');

  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('This browser cannot run the game');
  await check(page, 'unsupported browser');
});
