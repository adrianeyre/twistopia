# Development

Set up the project on [Windows](setup/windows.md), [macOS](setup/macos.md) or [Linux](setup/linux.md) first.

## Commands

| Command                  | What it does                                                                      |
| ------------------------ | --------------------------------------------------------------------------------- |
| `pnpm run dev`           | Runs the game at <http://localhost:3240>, and updates it as you work              |
| `pnpm run build`         | Builds the site in `dist`                                                         |
| `pnpm run preview`       | Serves the built site at <http://localhost:3241>                                  |
| `pnpm run format`        | Formats every file                                                                |
| `pnpm run models`        | Builds the [3D models](guides/models-and-materials.md)                            |
| `pnpm run pictures`      | Takes the pictures in the menus                                                   |
| `pnpm run photograph`    | Takes the photographs of each Ride in `docs/screenshots`                          |
| `pnpm run sounds`        | Builds the sounds                                                                 |
| `pnpm run icons`         | Draws the [icons and the picture for link previews](guides/search-and-sharing.md) |
| `pnpm run docs:models`   | Writes the pages about [each 3D model](models/README.md)                          |
| `pnpm run docs:pictures` | Takes the pictures that only the documents use                                    |

## Checks

```sh
pnpm run check                        # types, lint, formatting, assets, Ride definitions, models, model pages, saves, unit tests, build, download size
pnpm exec playwright install          # once, before the first browser test
pnpm run test:e2e                     # plays the game in Chromium, Firefox and WebKit, about 12 minutes
pnpm run test:e2e --project=chromium  # the same in one browser, which is quicker
pnpm run test:rides                   # places and rides every Ride in all three browsers, about 50 minutes
```

`pnpm run benchmark` builds a park with 2,000 Visitors, and reports how long each simulation step and each frame takes on every graphics setting. Close everything else first. After a build, `node scripts/benchmark.ts --minutes 30` watches the memory over a long visit instead. `pnpm run check:download --list` shows what the first download is made of.

Run them all before opening a pull request. GitHub runs everything in `pnpm run check` for each pull request, and again on `main` before each release. It splits the work into jobs that run side by side, in [`checks.yml`](../.github/workflows/checks.yml). It does not run the browser tests.

---

[Project structure](project-structure.md) · [Contributing](../CONTRIBUTING.md) · [Back to the README](../README.md)
