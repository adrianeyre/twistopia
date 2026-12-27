# Development

Set up the project on [Windows](setup/windows.md), [macOS](setup/macos.md) or [Linux](setup/linux.md) first.

## Commands

| Command                 | What it does                                                                      |
| ----------------------- | --------------------------------------------------------------------------------- |
| `npm run dev`           | Runs the game at <http://localhost:3240>, and updates it as you work              |
| `npm run build`         | Builds the site in `dist`                                                         |
| `npm run preview`       | Serves the built site at <http://localhost:3241>                                  |
| `npm run format`        | Formats every file                                                                |
| `npm run models`        | Builds the [3D models](guides/models-and-materials.md)                            |
| `npm run pictures`      | Takes the pictures in the menus                                                   |
| `npm run photograph`    | Takes the photographs of each Ride in `docs/screenshots`                          |
| `npm run sounds`        | Builds the sounds                                                                 |
| `npm run icons`         | Draws the [icons and the picture for link previews](guides/search-and-sharing.md) |
| `npm run docs:models`   | Writes the pages about [each 3D model](models/README.md)                          |
| `npm run docs:pictures` | Takes the pictures that only the documents use                                    |

## Checks

```sh
npm run check                     # types, lint, formatting, assets, Ride definitions, models, model pages, saves, unit tests, build, download size
npx playwright install            # once, before the first browser test
npm run test:e2e                  # plays the game in Chromium, Firefox and WebKit, about 12 minutes
npm run test:e2e -- --project=chromium   # the same in one browser, which is quicker
npm run test:rides                # places and rides every Ride in all three browsers, about 50 minutes
```

`npm run benchmark` builds a park with 2,000 Visitors, and reports how long each simulation step and each frame takes on every graphics setting. Close everything else first. After a build, `node scripts/benchmark.ts --minutes 30` watches the memory over a long visit instead. `npm run check:download -- --list` shows what the first download is made of.

Run them all before opening a pull request. On `main`, GitHub runs `npm run check` before each deployment, but not the browser tests.
---

[Project structure](project-structure.md) · [Contributing](../CONTRIBUTING.md) · [Back to the README](../README.md)
