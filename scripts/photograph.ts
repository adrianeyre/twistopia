import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

/**
 * Photographs Rides, Coasters and scenery in the model viewer, four views to a picture, for the
 * visual sign-off (PRD 8.2):
 *   npm run photograph -- teacups silver-comet
 *
 *   --out <folder>    where to save, instead of docs/screenshots
 *   --view <query>    a view of your own, up to four times, such as "camera=30,18,2&at=20&seat=yes"
 */
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', default: 'docs/screenshots' },
    view: { type: 'string', multiple: true },
  },
});
if (positionals.length === 0) {
  console.error('Name at least one model, Ride or Coaster to photograph.');
  process.exit(1);
}

const RIDE = [
  'camera=28,14,1.5&riders=yes&at=22',
  'camera=215,28,2.4&riders=yes&at=30',
  'camera=28,14,1.5&riders=yes&at=22&night=yes',
  'riders=yes&at=26&seat=yes',
];
const COASTER = [
  'camera=35,22,1.25&at=90',
  'camera=50,14,1.6&look=12',
  'camera=35,22,1.25&at=90&night=yes',
  'at=110&seat=yes',
];
const THING = ['camera=25,12,1.7', 'camera=205,20,1.8', 'camera=25,12,1.7&night=yes', 'level=2'];

const isDefined = (kind: 'rides' | 'blueprints', name: string) =>
  existsSync(`src/simulation/content/${kind}/${name}.json`);

const server = await createServer({
  logLevel: 'error',
  server: { port: 0, strictPort: false, watch: null, hmr: false },
});
await server.listen();
const address = server.resolvedUrls?.local[0] ?? '';
const browser = await chromium.launch({ channel: 'chromium' });
const [width, height] = [800, 500];
let failures = 0;
for (const name of positionals) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (error) => {
    failures++;
    console.error(`${name}: ${error.message}`);
  });
  const usual = isDefined('blueprints', name) ? COASTER : isDefined('rides', name) ? RIDE : THING;
  const shots: string[] = [];
  for (const view of values.view ?? usual) {
    await page.goto(`${address}viewer.html?model=${name}&moving=no&${view}`);
    await page.addStyleTag({ content: '.viewer-panel { display: none }' });
    await page.locator('[role=status]', { hasNotText: 'Loading' }).waitFor({ state: 'attached' });
    // Models arrive one by one, and then their detail levels fade in.
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1_500);
    shots.push((await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64'));
  }
  // The browser puts the four together, so no image library is needed.
  const sheet = await page.evaluate(
    async ([pictures, w, h]) => {
      const canvas = document.createElement('canvas');
      const columns = pictures.length > 1 ? 2 : 1;
      canvas.width = w * columns;
      canvas.height = h * Math.ceil(pictures.length / columns);
      const context = canvas.getContext('2d');
      for (const [index, picture] of pictures.entries()) {
        const image = new Image();
        image.src = `data:image/jpeg;base64,${picture}`;
        await image.decode();
        context?.drawImage(image, (index % columns) * w, Math.floor(index / columns) * h);
      }
      return canvas.toDataURL('image/jpeg', 0.82).split(',')[1] ?? '';
    },
    [shots, width, height] as const,
  );
  const file = `${values.out}/${name}.jpg`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(sheet, 'base64'));
  console.log(file);
  await page.close();
}
await browser.close();
await server.close();
process.exit(failures > 0 ? 1 : 0);
