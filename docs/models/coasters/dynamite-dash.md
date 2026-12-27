<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Dynamite Dash

The fuse is lit! Crates of dynamite zigzag down the quarry, through a blasted arch and under the ground.

![Dynamite Dash](../../../public/pictures/blueprint-dynamite-dash.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Mine Train           |
| Room for           | 20 riders in a train |
| Pieces of track    | 50                   |
| Excitement         | 6.3 out of 10        |
| Intensity          | 5.3 out of 10        |
| Nausea             | 3.4 out of 10        |
| Costs to build     | £13,918              |
| First ticket price | £9                   |
| Research           | £1,000, after mine   |

## Models

| File                                                                        | What it is           | Size    | Triangles, from near to far | Made by                                                          |
| --------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ---------------------------------------------------------------- |
| [`dynamite-dash-car`](../../../public/models/dynamite-dash-car.glb)         | One car of the train | 379 KB  | 30,212, 8,346, 1,128        | [Code](../../../scripts/models/sources/dynamite-dash-car.ts)     |
| [`dynamite-dash-station`](../../../public/models/dynamite-dash-station.glb) | The station          | 1129 KB | 71,488, 27,880, 8,208       | [Code](../../../scripts/models/sources/dynamite-dash-station.ts) |
| [`dynamite-dash-arch`](../../../public/models/dynamite-dash-arch.glb)       | Scenery on the track | 497 KB  | 21,524, 11,288, 2,782       | [Code](../../../scripts/models/sources/dynamite-dash-arch.ts)    |

Its parts, which the game can move or show one at a time:

- `dynamite-dash-car`: `car`, `nose`, `tail`
- `dynamite-dash-station`: `static`
- `dynamite-dash-arch`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=dynamite-dash-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/dynamite-dash.json).

## More pictures

![Dynamite Dash in a park](../../../docs/screenshots/dynamite-dash.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
