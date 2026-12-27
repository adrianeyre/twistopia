<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Landing Beacon

A bright blue lamp on three legs, so that nobody lands on the flower beds.

![Landing Beacon](../../../public/pictures/scenery-landing-beacon.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | On the ground           |
| Size             | 1 by 1 tile, 3.8 m high |
| Costs to build   | £50                     |
| Light after dark | Reaches 9 m             |

## Model

| File                                                          | What it is     | Size  | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ----- | --------------------------- | --------------------------------------------------------- |
| [`landing-beacon`](../../../public/models/landing-beacon.glb) | The whole item | 75 KB | 4,348, 1,964, 402           | [Code](../../../scripts/models/sources/landing-beacon.ts) |

Its parts, which the game can move or show one at a time:

- `landing-beacon`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=landing-beacon>.

The numbers come from [its definition](../../../src/simulation/content/scenery/landing-beacon.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
