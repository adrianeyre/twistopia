<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Moon Rocket

A shining rocket on its launch pad, with the ladder down and the lights on.

![Moon Rocket](../../../public/pictures/scenery-moon-rocket.webp)

## In the game

|                  |                          |
| ---------------- | ------------------------ |
| Goes             | On the ground            |
| Size             | 2 by 2 tiles, 8.5 m high |
| Costs to build   | £340                     |
| Light after dark | Reaches 8 m              |

## Model

| File                                                    | What it is     | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`moon-rocket`](../../../public/models/moon-rocket.glb) | The whole item | 379 KB | 27,028, 10,712, 1,546       | [Code](../../../scripts/models/sources/moon-rocket.ts) |

Its parts, which the game can move or show one at a time:

- `moon-rocket`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=moon-rocket>.

The numbers come from [its definition](../../../src/simulation/content/scenery/moon-rocket.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
