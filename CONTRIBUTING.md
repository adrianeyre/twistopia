# Contributing

[Development](docs/development.md) explains how to install, run and check the project.

## Definition of done

Work is done when all of these are true:

- [ ] `pnpm run check` and `pnpm run test:e2e` pass on your machine. After a change to a Ride, `pnpm run test:rides` passes too.
- [ ] The simulation has no unseeded randomness and reads no clock.
- [ ] Every new asset is in the [licence register](#adding-an-asset).
- [ ] Code, interface text and documents use the terms in the [glossary](GLOSSARY.md).
- [ ] The README, glossary, PRD and ADRs still match the code.

To add a Ride, follow [this guide](docs/guides/adding-a-ride.md). For models, follow [this one](docs/guides/models-and-materials.md), and for scenarios, [this one](docs/guides/adding-a-scenario.md).

## Commit messages

Releases are made from commit messages, so write them as [Conventional Commits](https://www.conventionalcommits.org). The words after the colon go into the changelog, which Players can read.

| Start with                                     | For                                      | New version    |
| ---------------------------------------------- | ---------------------------------------- | -------------- |
| `feat:`                                        | Something new                            | 1.2.0 to 1.3.0 |
| `fix:` or `perf:`                              | A repair, or something faster            | 1.2.0 to 1.2.1 |
| `feat!:`, or `BREAKING CHANGE:` at the end     | Something that no longer works as before | 1.2.0 to 2.0.0 |
| `docs:`, `test:`, `refactor:`, `ci:`, `chore:` | Everything else                          | No release     |

A commit that starts with none of these makes no release. If you squash a pull request, its title is the message that counts.

## Rules the checks enforce

- **Simulation code stands alone.** Files in `src/simulation` cannot import rendering, UI or page code, nor three.js or React ([ADR 0002](docs/architectural-decision-record/0002-simulation-in-a-web-worker.md)).
- **The simulation is repeatable.** It cannot use `Math.random`, `Date` or `performance.now`. Use `src/simulation/random.ts`, and count fixed steps instead of time ([ADR 0003](docs/architectural-decision-record/0003-repeatable-simulation.md)).
- **Rendering and UI stay apart.** Neither can import the other.
- **Ride definitions are valid.** Every JSON file in `src/simulation/content` must match its schema, and its model must have the right parts.
- **Every model has a page.** `pnpm run docs:models` writes [`docs/models`](docs/models/README.md) and the list in the README. Run it after changing a model or a definition.
- **Models are small enough.** One Ride's models add up to at most 5 MB, with at least three detail levels.
- **The first download is small.** Everything up to a playable new park adds up to at most 10 MB before compression. A browser test checks that nothing is missing from the sum. If a new park needs another file, add it to `FIRST_FILES` in `scripts/download-size.ts`.
- **Menus and panels are accessible.** Browser tests check each one against WCAG 2.2 AA, with the Tab key, and with text at twice the size. Add every new screen to `tests/e2e/accessibility.spec.ts`.
- **Everything in a menu has a picture.** After changing how something looks, take its picture again with [`pnpm run pictures`](docs/guides/models-and-materials.md#pictures-in-the-menus). A test fails if one is missing.
- **Models, pictures and sounds have a hash in their built name.** Use `addressOf` in `src/addresses.ts` to find one, so that a tab that is open [outlives a deployment](docs/guides/releasing.md#tabs-that-are-already-open).
- **No third-party requests.** The built page's security policy blocks them, and a browser test checks. The policy allows WebAssembly only because unpacking compressed models needs it. Do not add analytics.

Three more rules rely on review:

- The page changes park state only by sending a command from `src/simulation/commands.ts`.
- Every dialog is a `Modal`. `src/ui/Modal.tsx` gives them all the same width, title, cross and row of buttons. Pass the buttons as its `footer`, with the main one last.
- Do not use SharedArrayBuffer, because GitHub Pages cannot send the headers it needs.

## Browser tests

`pnpm run test:e2e` and `pnpm run test:rides` run in Chromium, Firefox and WebKit, one after another. Add `--project=chromium` for one browser while you work.

If Playwright's Firefox stops with "Could not find profile folder" on a Mac, it may not create its own folder there. Give it an empty home folder: `CFFIXED_USER_HOME=$(mktemp -d) pnpm exec playwright test --project=firefox`.

## Changing what a save holds

A saved park, in the browser or in a park file, must open in every later version of the game. `pnpm run check:saves` fails if the saved form of a park changes without a new version.

1. **Change `ParkState`**, and `src/simulation/save-schema.ts` to match. The code does not compile until they agree.
2. **Raise `SAVE_VERSION`** in `src/simulation/save.ts` by one.
3. **Add one step** to the end of `MIGRATIONS` in `src/simulation/migrate.ts`, from the version before to this one. Write out the values that it adds, instead of asking the rest of the game for them. Never change an older step.
4. **Run `pnpm run saves:record`.** It writes down the new format, and keeps a sample park for the tests to open. Commit both. Never change or delete an older sample.

Two rules follow from this:

- **A released ID is never reused or removed.** Saved parks refer to every Ride, Stall, Facility, Blueprint, theme, scenario and piece of scenery by its ID. The check fails if one goes. To retire a Ride, hide it from the build menu instead.
- **After you add a definition, run `pnpm run saves:record`** to add its ID to the list.

The browser keeps the original of an older save until the upgraded one has been written in full.

## Adding an asset

An asset is any model, texture, font or sound. The repository is made public with its full history, so a file with the wrong licence cannot simply be deleted later. **Check the licence before you commit** ([ADR 0007](docs/architectural-decision-record/0007-redistributable-assets-only.md)).

1. Read the licence on the asset's own page, not in a search result. It must be one of these:

   | Licence              | Write it as                |
   | -------------------- | -------------------------- |
   | CC0 1.0              | `CC0-1.0`                  |
   | CC BY 3.0 or 4.0     | `CC-BY-3.0` or `CC-BY-4.0` |
   | Made by this project | `Own work`                 |

   Licences marked NC, ND or SA are not allowed, nor are "free" or "royalty free" ones.

2. Add the file, and an entry for it in `assets/register.json`:

   ```json
   {
     "file": "public/models/horse.glb",
     "kind": "model",
     "title": "Carousel horse",
     "source": "https://example.com/horse",
     "author": "A. Maker",
     "licence": "CC-BY-4.0",
     "changes": "Reduced the number of triangles"
   }
   ```

   - `kind` is `model`, `texture`, `font` or `sound`.
   - `changes` lists what you altered, or `None`. CC BY requires this.
   - For commissioned or bought work, add `permission` with a link to the written terms that allow redistribution.

   All sounds so far are `Own work`, made by `pnpm run sounds` from the recipes in `scripts/sounds`. That command also needs an entry here for each new file. The credits screen reads this register, so nothing else needs to change.

3. Run `pnpm run check:assets`. It fails if a file has no entry, an entry has no file, or a licence is not allowed.

To allow another licence, first confirm that it permits redistribution. Then add it to `ALLOWED_LICENCES` in `scripts/asset-register.ts`, and explain why in the pull request.
