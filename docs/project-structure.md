# Project structure

The game is static files with no server ([ADR 0001](architectural-decision-record/0001-no-backend.md)). The park runs in a Web Worker, and the page draws it with three.js and React ([ADR 0002](architectural-decision-record/0002-simulation-in-a-web-worker.md)).

| Folder                 | Holds                                                                           |
| ---------------------- | ------------------------------------------------------------------------------- |
| `src/simulation`       | The park itself, in plain TypeScript. It has no access to the page or the clock |
| `src/worker`           | Runs the simulation in a Web Worker and plays its snapshots back smoothly       |
| `src/storage`          | Saves parks and Blueprints in the browser                                       |
| `src/session`          | One visit to a park, joining the Worker, the controls and the cameras           |
| `src/build`            | The build view's camera, aiming and previews                                    |
| `src/explore`          | The Avatar, collisions, cameras and controls                                    |
| `src/input`            | What each key, gamepad button and finger does, and how to change the keys       |
| `src/games`            | The rules and scores of the mini-games                                          |
| `src/sound`            | What can be heard, from where, and the subtitles                                |
| `src/rendering`        | The 3D scene                                                                    |
| `src/ui`               | Menus and on-screen text                                                        |
| `src/stores`           | Interface state and settings                                                    |
| `src/viewer`           | A page that shows one model at a time, at `/viewer.html`                        |
| `src/studio`           | A page that `pnpm run pictures` uses to photograph everything in the menus      |
| `src/app`              | Joins it all together                                                           |
| `scripts/models`       | The code that builds every 3D model                                             |
| `public/models`        | The models that the game loads. Built by `pnpm run models`                      |
| `public/pictures`      | The pictures in the menus. Taken by `pnpm run pictures`                         |
| `scripts/sounds`       | The code that builds every sound and tune                                       |
| `public/sounds`        | The sounds that the game loads. Built by `pnpm run sounds`                      |
| `assets/register.json` | Where every asset came from, and its licence                                    |

## Built with

| Library                                                                                         | For                                  |
| ----------------------------------------------------------------------------------------------- | ------------------------------------ |
| [React](https://react.dev) and [React Three Fiber](https://r3f.docs.pmnd.rs)                    | The menus and the scene              |
| [three.js](https://threejs.org)                                                                 | 3D drawing                           |
| [Zustand](https://zustand.docs.pmnd.rs)                                                         | Settings and interface state         |
| [Zod](https://zod.dev)                                                                          | Checking definitions and saved parks |
| [Vite](https://vite.dev), [Vitest](https://vitest.dev) and [Playwright](https://playwright.dev) | Building and testing                 |

---

[Development](development.md) · [3D models](models/README.md) · [Back to the README](../README.md)
