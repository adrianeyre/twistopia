import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import type { Page } from '@playwright/test';
import { fullIcon, smallIcon } from './icons/artwork.ts';
import { icoOf } from './icons/ico.ts';
import { sharePage } from './icons/share.ts';

/**
 * Draws every icon and the picture for link previews: `pnpm run icons`. The artwork is in
 * scripts/icons, so that all sizes come from one drawing.
 */
const OUT = 'public';

async function png(page: Page, svg: string, size: number): Promise<Buffer> {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
  );
  return page.screenshot({ omitBackground: true });
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const write = (name: string, contents: Buffer | string) => {
    writeFileSync(join(OUT, name), contents);
    console.log(`${join(OUT, name)}  ${Math.ceil(Buffer.byteLength(contents) / 1024)} KB`);
  };
  write('favicon.svg', `${smallIcon()}\n`);
  const small = [];
  for (const size of [16, 32, 48]) small.push({ size, png: await png(page, smallIcon(), size) });
  write('favicon.ico', icoOf(small));
  for (const size of [192, 512, 1024]) {
    write(`icon-${size}.png`, await png(page, fullIcon('rounded'), size));
  }
  // Apple and Android cut the corners themselves, so these fill the square.
  write('apple-touch-icon.png', await png(page, fullIcon('square'), 180));
  for (const size of [192, 512]) {
    write(`icon-maskable-${size}.png`, await png(page, fullIcon('maskable'), size));
  }
  await page.setViewportSize({ width: 1200, height: 630 });
  const photograph = readFileSync('docs/screenshots/gallopers-close-up.jpg').toString('base64');
  await page.setContent(sharePage(`data:image/jpeg;base64,${photograph}`), { waitUntil: 'load' });
  write('og-image.jpg', await page.screenshot({ type: 'jpeg', quality: 84 }));
} finally {
  await browser.close();
}
