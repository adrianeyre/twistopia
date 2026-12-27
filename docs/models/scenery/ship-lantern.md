<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Ship's Lantern

A brass lantern that hangs from a curved timber.

![Ship's Lantern](../../../public/pictures/scenery-ship-lantern.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | On the ground           |
| Size             | 1 by 1 tile, 3.8 m high |
| Costs to build   | £50                     |
| Light after dark | Reaches 9 m             |

## Model

| File                                                      | What it is     | Size  | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ----- | --------------------------- | ------------------------------------------------------- |
| [`ship-lantern`](../../../public/models/ship-lantern.glb) | The whole item | 91 KB | 5,940, 2,394, 298           | [Code](../../../scripts/models/sources/ship-lantern.ts) |

Its parts, which the game can move or show one at a time:

- `ship-lantern`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=ship-lantern>.

The numbers come from [its definition](../../../src/simulation/content/scenery/ship-lantern.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
