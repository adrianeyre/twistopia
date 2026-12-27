<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Ship's Rail

Turned posts and a rope, like the side of a ship.

![Ship's Rail](../../../public/pictures/scenery-ship-rail.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | Along the side of a tile |
| Size           | 1 by 1 tile, 1.2 m high  |
| Costs to build | £14                      |

## Model

| File                                                | What it is     | Size   | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------ | --------------------------- | ---------------------------------------------------- |
| [`ship-rail`](../../../public/models/ship-rail.glb) | The whole item | 100 KB | 7,796, 2,422, 340           | [Code](../../../scripts/models/sources/ship-rail.ts) |

Its parts, which the game can move or show one at a time:

- `ship-rail`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=ship-rail>.

The numbers come from [its definition](../../../src/simulation/content/scenery/ship-rail.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
