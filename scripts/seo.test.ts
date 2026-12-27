import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE, llmsTxt, robotsTxt, sitemapXml, structuredData } from './seo.ts';

const page = readFileSync('index.html', 'utf8');
/** The value of a tag such as `<meta name="…" content="…">`, however it is laid out. */
const meta = (key: string) =>
  new RegExp(`<meta\\s+(?:name|property)="${key}"\\s+content="([^"]*)"`).exec(page)?.[1] ?? '';
const countIn = (folder: string) =>
  Object.keys(import.meta.glob('../src/simulation/content/*/*.json')).filter((path) =>
    path.includes(`/${folder}/`),
  ).length;

/** The width and height that a PNG says it has. */
const pngSize = (file: string) => {
  const bytes = readFileSync(join('public', file));
  expect(bytes.toString('latin1', 1, 4)).toBe('PNG');
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
};

describe('the tags for search engines and link previews', () => {
  it('fit in the space that a search result has', () => {
    const title = /<title>([^<]+)<\/title>/.exec(page)?.[1] ?? '';
    expect(title.length).toBeGreaterThan(20);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(meta('description').length).toBeGreaterThan(100);
    expect(meta('description').length).toBeLessThanOrEqual(160);
  });

  it('give every kind of preview a title, a description and a picture', () => {
    for (const kind of ['og', 'twitter']) {
      expect(meta(`${kind}:title`)).not.toBe('');
      expect(meta(`${kind}:description`)).not.toBe('');
      expect(meta(`${kind}:image:alt`)).not.toBe('');
      // Previews need a whole address.
      expect(meta(`${kind}:image`)).toBe(`${SITE}/og-image.jpg`);
    }
    expect(meta('twitter:card')).toBe('summary_large_image');
    // Some apps, such as WhatsApp, leave out a picture that is larger than this.
    expect(readFileSync('public/og-image.jpg').length).toBeLessThan(300_000);
  });

  it('count the Rides and Coasters that there are', () => {
    const [coasters, others] = [countIn('blueprints'), countIn('rides')];
    for (const words of [meta('description'), llmsTxt()]) {
      expect(words).toContain(`${coasters + others} rides`);
      expect(words).toMatch(new RegExp(`\\b${coasters} (of them|are) roller coasters`));
    }
    expect(llmsTxt()).toContain(`${countIn('stalls')} stalls`);
  });

  it('name only icons that are there, at the size that they say', () => {
    for (const [, file = ''] of page.matchAll(/<link\s+rel="[\w-]*icon"\s+href="\/([^"]+)"/g)) {
      expect(existsSync(join('public', file)), file).toBe(true);
    }
    expect(pngSize('apple-touch-icon.png')).toEqual([180, 180]);
    const { icons } = JSON.parse(readFileSync('public/site.webmanifest', 'utf8')) as {
      icons: { src: string; sizes: string; type: string; purpose: string }[];
    };
    for (const { src, sizes, type } of icons.filter(({ type }) => type === 'image/png')) {
      expect(`${pngSize(src).join('x')} ${type}`).toBe(`${sizes} image/png`);
    }
    expect(icons.filter(({ purpose }) => purpose === 'maskable')).toHaveLength(2);
  });
});

describe('the files for search engines', () => {
  it('lead to the page', () => {
    expect(robotsTxt()).toContain(`Sitemap: ${SITE}/sitemap.xml`);
    expect(sitemapXml(new Date('2027-01-02T03:04:05Z'))).toContain('<lastmod>2027-01-02</lastmod>');
    expect(page).toContain(`<link rel="canonical" href="${SITE}/" />`);
  });

  it('describe the game as data that cannot leave its script tag', () => {
    const data = structuredData('1.2.3</script>');
    expect(data).not.toContain('<');
    const { '@graph': graph } = JSON.parse(data) as { '@graph': Record<string, unknown>[] };
    expect(graph.map((each) => each['softwareVersion']).filter(Boolean)).toEqual([
      '1.2.3</script>',
    ]);
  });
});
