import type { Plugin } from 'vite';

/** What search engines and assistants read, besides the tags that are written in index.html. */

export const SITE = 'https://twistopia.adrianeyre.co.uk';
const REPOSITORY = 'https://github.com/adrianeyre/twistopia';
const DESCRIPTION =
  'A free 3D theme park game that runs in your browser. Design a park with roller coasters, rides and stalls, then walk in and ride everything you built.';

export const robotsTxt = (): string => `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`;

/** The one page there is, when it was built, and the picture of it. */
export const sitemapXml = (built: Date): string => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE}/</loc>
    <lastmod>${built.toISOString().slice(0, 10)}</lastmod>
    <image:image>
      <image:loc>${SITE}/og-image.jpg</image:loc>
    </image:image>
  </url>
</urlset>
`;

/** A summary for AI assistants (llmstxt.org). */
export const llmsTxt = (): string => `# Twistopia

> ${DESCRIPTION}

There are 200 rides, of which 50 are roller coasters, and 20 stalls. Career, Sandbox and five Challenges are three ways to play. Parks are saved in the browser. There is no account, no download and no tracking. It works with a keyboard and mouse or by touch, and needs a current version of Chrome, Edge, Firefox or Safari, with WebGL 2.

- [Play Twistopia](${SITE}/)
- [Source code and documentation](${REPOSITORY})
`;

/** Says in schema.org's words that this page is a free game. */
export function structuredData(version: string): string {
  const home = `${SITE}/`;
  const author = {
    '@type': 'Person',
    '@id': `${home}#author`,
    name: 'Adrian Eyre',
    url: 'https://github.com/adrianeyre',
  };
  const by = { '@id': author['@id'] };
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${home}#website`,
        url: home,
        name: 'Twistopia',
        description: DESCRIPTION,
        inLanguage: 'en-GB',
        publisher: by,
      },
      {
        // Google shows a game as an app only when it is both.
        '@type': ['VideoGame', 'WebApplication'],
        '@id': `${home}#game`,
        name: 'Twistopia',
        url: home,
        description: DESCRIPTION,
        image: `${SITE}/og-image.jpg`,
        genre: ['Theme park', 'Simulation', 'Construction and management'],
        applicationCategory: 'GameApplication',
        gamePlatform: 'Web browser',
        operatingSystem: 'Windows, macOS, Linux, Android, iOS',
        browserRequirements: 'Requires JavaScript and WebGL 2',
        playMode: 'SinglePlayer',
        softwareVersion: version,
        inLanguage: 'en-GB',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'GBP' },
        author: by,
      },
      author,
    ],
  };
  // No text in it can close the script tag that it sits in.
  return JSON.stringify(graph).replaceAll('<', '\\u003c');
}

export function seo(version: string): Plugin {
  return {
    name: 'seo',
    transformIndexHtml: {
      order: 'post',
      handler: (_html, { path }) =>
        path === '/index.html'
          ? [
              {
                tag: 'script',
                attrs: { type: 'application/ld+json' },
                children: structuredData(version),
                injectTo: 'head',
              },
            ]
          : [],
    },
    generateBundle() {
      // A Worker is built by plugins of its own, so these are written only once.
      const files = {
        'robots.txt': robotsTxt(),
        'sitemap.xml': sitemapXml(new Date()),
        'llms.txt': llmsTxt(),
      };
      for (const [fileName, source] of Object.entries(files)) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
  };
}
