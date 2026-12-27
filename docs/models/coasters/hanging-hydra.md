<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Hanging Hydra

Dangle over the swamp while a serpent with seven heads snaps at your feet from every side.

![Hanging Hydra](../../../public/pictures/blueprint-hanging-hydra.webp)

## In the game

|                    |                           |
| ------------------ | ------------------------- |
| Kind               | Inverted Coaster          |
| Room for           | 14 riders in a train      |
| Pieces of track    | 45                        |
| Excitement         | 9.3 out of 10             |
| Intensity          | 8.9 out of 10             |
| Nausea             | 7.3 out of 10             |
| Costs to build     | £40,653                   |
| First ticket price | £16.50                    |
| Research           | £2,500, after Night Talon |

## Models

| File                                                                        | What it is           | Size    | Triangles, from near to far | Made by                                                          |
| --------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ---------------------------------------------------------------- |
| [`hanging-hydra-car`](../../../public/models/hanging-hydra-car.glb)         | One car of the train | 775 KB  | 64,488, 19,456, 2,684       | [Code](../../../scripts/models/sources/hanging-hydra-car.ts)     |
| [`hanging-hydra-station`](../../../public/models/hanging-hydra-station.glb) | The station          | 1295 KB | 85,828, 26,800, 3,908       | [Code](../../../scripts/models/sources/hanging-hydra-station.ts) |
| [`hanging-hydra-serpent`](../../../public/models/hanging-hydra-serpent.glb) | Scenery on the track | 1753 KB | 141,336, 42,496, 6,432      | [Code](../../../scripts/models/sources/hanging-hydra-serpent.ts) |

Its parts, which the game can move or show one at a time:

- `hanging-hydra-car`: `car`, `nose`, `tail`
- `hanging-hydra-station`: `static`
- `hanging-hydra-serpent`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=hanging-hydra-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/hanging-hydra.json).

## More pictures

![Hanging Hydra in a park](../../../docs/screenshots/hanging-hydra.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
