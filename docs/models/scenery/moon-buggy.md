<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Moon Buggy

A buggy for two, with room at the back for interesting rocks.

![Moon Buggy](../../../public/pictures/scenery-moon-buggy.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | On the ground            |
| Size           | 2 by 1 tiles, 2.3 m high |
| Costs to build | £95                      |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`moon-buggy`](../../../public/models/moon-buggy.glb) | The whole item | 344 KB | 22,028, 6,060, 1,310        | [Code](../../../scripts/models/sources/moon-buggy.ts) |

Its parts, which the game can move or show one at a time:

- `moon-buggy`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=moon-buggy>.

The numbers come from [its definition](../../../src/simulation/content/scenery/moon-buggy.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
