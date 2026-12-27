import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

/**
 * Photographs everything in the menus, with the models as they are now. Name some to take only
 * those again, by the start of their names:
 *   npm run pictures -- ride-gallopers staff
 */
const OUT = 'public/pictures';

const server = await createServer({ server: { port: 3243, strictPort: true }, logLevel: 'warn' });
await server.listen();
const browser = await chromium.launch({
  channel: 'chromium',
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  ],
});
let failures = 0;
try {
  const page = await browser.newPage();
  page.on('pageerror', (error) => console.error(error.message));
  await page.goto('http://localhost:3243/studio.html');
  await page.waitForFunction(() => window.studio !== undefined);
  const wanted = process.argv.slice(2);
  const names = (await page.evaluate(() => window.studio?.names ?? [])).filter(
    (name) => wanted.length === 0 || wanted.some((start) => name.startsWith(start)),
  );
  if (names.length === 0) throw new Error(`No picture is called ${wanted.join(' or ')}.`);
  mkdirSync(OUT, { recursive: true });
  for (const name of names) {
    try {
      const address = await page.evaluate((each) => window.studio?.photograph(each), name);
      const file = join(OUT, `${name}.webp`);
      writeFileSync(file, Buffer.from(address?.split(',')[1] ?? '', 'base64'));
      console.log(`${file}  ${Math.round(statSync(file).size / 1024)} KB`);
    } catch (error) {
      failures++;
      console.error(`${name}: ${String(error)}`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
if (failures > 0) {
  console.error(`${failures} pictures could not be taken.`);
  process.exitCode = 1;
}
