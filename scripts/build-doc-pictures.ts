import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';
import { createServer } from 'vite';

/**
 * Takes the pictures that the documents need and the menus do not have: `pnpm run docs:pictures`.
 * Name some to take only those: `pnpm run docs:pictures title-screen burger`.
 */
const OUT = 'docs/screenshots';
const SITE = 'http://localhost:3244';
const AT_ONCE = 3;

/** Models that no menu shows. */
const MODELS = [
  ...[
    'balloon',
    'burger',
    'candyfloss',
    'chips',
    'coffee',
    'cuddly-bear',
    'cuddly-duck',
    'doughnut',
    'drink',
  ],
  ...['hat', 'ice-cream', 'slush', 'souvenir-bag', 'toy-monkey'],
  ...['cuddly-mole', 'mint-tea', 'pizza-slice', 'popcorn', 'smoothie', 'umbrella-hat'],
  ...['balloon-bunch', 'litter', 'park-gate', 'season-pumpkins', 'season-tree', 'sick'],
];

type Shot = readonly [name: string, take: (page: Page, file: string) => Promise<void>];
const save = (page: Page, file: string) =>
  page.screenshot({ path: file, type: 'jpeg', quality: 86 });
const press = (page: Page, name: string | RegExp) =>
  page
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first()
    .click();

async function newPark(page: Page): Promise<void> {
  await page.goto(SITE);
  await press(page, 'New park');
  await page.getByRole('radio', { name: /^Sandbox/ }).check();
  await page.getByRole('checkbox', { name: 'Show me how to play' }).uncheck();
  await press(page, 'Start building');
  await page.locator('.hud[data-view="build"]').waitFor();
}

/** A model by itself, seen in the model viewer. */
const model = (name: string, address: string): Shot => [
  `models/${name}`,
  async (page, file) => {
    await page.setViewportSize({ width: 1000, height: 625 });
    await page.goto(`${SITE}/viewer.html?${address}&moving=no`);
    await page.locator('canvas').waitFor();
    // Everything but the canvas is a control.
    await page.addStyleTag({
      content: '#root :not(canvas):not(:has(canvas)) { visibility: hidden !important; }',
    });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2500);
    await save(page, file);
  },
];

/** Turn, tilt and distance, for models that do not fit in the usual view. */
const CAMERAS: Readonly<Record<string, string>> = {
  balloon: '0,12,4.2',
  'cuddly-bear': '205,15,4',
  hat: '0,18,4.6',
  'cuddly-mole': '205,15,4',
  'umbrella-hat': '0,18,4.6',
  'souvenir-bag': '30,18,3.2',
};

const SHOTS: readonly Shot[] = [
  ...MODELS.map((name) =>
    model(name, `model=${name}${CAMERAS[name] ? `&camera=${CAMERAS[name]}` : ''}`),
  ),
  model('visitors', 'model=person'),
  [
    'models/avatar',
    async (page, file) => {
      await newPark(page);
      await page.keyboard.press('KeyV');
      await page.locator('.hud[data-view="explore"]').waitFor();
      await page.waitForTimeout(3000);
      await page.addStyleTag({ content: '.hud { visibility: hidden !important; }' });
      await save(page, file);
    },
  ],
  [
    'title-screen',
    async (page, file) => {
      await page.goto(SITE);
      await page.getByRole('contentinfo').waitFor();
      await save(page, file);
    },
  ],
  [
    'changelog',
    async (page, file) => {
      await page.goto(SITE);
      await press(page, /^Version/);
      await page.getByRole('dialog').getByRole('listitem').first().waitFor();
      await save(page, file);
    },
  ],
  ...(
    [
      ['menu-rides', 'Rides'],
      ['menu-coasters', 'Coasters'],
      ['menu-staff', 'Staff'],
    ] as const
  ).map(([name, menu]): Shot => [
    name,
    async (page, file) => {
      await newPark(page);
      await press(page, menu);
      await page.locator('img').first().waitFor();
      // The park behind the menu is still being drawn.
      await page.waitForTimeout(2500);
      await save(page, file);
    },
  ]),
];

async function takeAll(browser: Browser, waiting: Shot[]): Promise<void> {
  for (let next = waiting.shift(); next; next = waiting.shift()) {
    const [name, take] = next;
    const file = join(OUT, `${name}.jpg`);
    // Each page is a new Player, with no parks.
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(15_000);
    try {
      await take(page, file);
      console.log(`${file}  ${Math.round(statSync(file).size / 1024)} KB`);
    } catch (error) {
      process.exitCode = 1;
      console.error(`${name}: ${String(error)}`);
    }
    await page.close();
  }
}

const wanted = process.argv.slice(2);
const waiting = SHOTS.filter(
  ([name]) => wanted.length === 0 || wanted.includes(name.replace('models/', '')),
);
mkdirSync(join(OUT, 'models'), { recursive: true });
const server = await createServer({ server: { port: 3244, strictPort: true }, logLevel: 'warn' });
await server.listen();
const browser = await chromium.launch({
  channel: 'chromium',
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  ],
});
try {
  await Promise.all(Array.from({ length: AT_ONCE }, () => takeAll(browser, waiting)));
} finally {
  await browser.close();
  await server.close();
}
