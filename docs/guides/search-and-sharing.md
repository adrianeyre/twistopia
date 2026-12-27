# Search engines, link previews and icons

How the site looks in search results, in a chat and on a home screen.

## What is where

| What                                                        | Where                                               |
| ----------------------------------------------------------- | --------------------------------------------------- |
| Title, description and link preview                         | `index.html`                                        |
| Structured data, `robots.txt`, `sitemap.xml` and `llms.txt` | `scripts/seo.ts`, which writes them into each build |
| Name and icons for an installed game                        | `public/site.webmanifest`                           |
| Drawings of the icons and the link preview                  | `scripts/icons`                                     |

`scripts/seo.test.ts` checks that the title and description fit in a search result, that every icon has the size that it says, and that the number of Rides is right. If you add a Ride, change that number in `index.html` and `scripts/seo.ts`.

## Icons

`pnpm run icons` draws all of them from one design.

| File                                             | Used by                                                                       |
| ------------------------------------------------ | ----------------------------------------------------------------------------- |
| `favicon.svg`                                    | Tabs in current browsers, sharp at any size                                   |
| `favicon.ico`                                    | Older browsers, search results and Windows shortcuts, at 16, 32 and 48 pixels |
| `apple-touch-icon.png`                           | iPhone, iPad and Safari, at 180 pixels                                        |
| `icon-192.png`, `icon-512.png`, `icon-1024.png`  | Installed on Windows, macOS, Linux and ChromeOS                               |
| `icon-maskable-192.png`, `icon-maskable-512.png` | Android, which cuts them to its own shape                                     |

## Link previews

![The picture that a link shows](../../public/og-image.jpg)

Facebook, WhatsApp, LinkedIn, Slack, Discord, iMessage and X all read the tags in `index.html`. They keep what they find, sometimes for days. After a change, ask them to look again with the [Facebook sharing debugger](https://developers.facebook.com/tools/debug/) or the [LinkedIn post inspector](https://www.linkedin.com/post-inspector/).

Previews work only on the live site, because those services have to be able to open the page.

## After the first deployment

Add the site to [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters), and give each one `https://twistopia.adrianeyre.co.uk/sitemap.xml`. Check the structured data with the [Rich Results Test](https://search.google.com/test/rich-results).
