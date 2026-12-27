<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Ship's Wheel

A great spoked wheel with brass ends to its handles.

![Ship's Wheel](../../../public/pictures/scenery-ship-wheel.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 2.2 m high |
| Costs to build | £60                     |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`ship-wheel`](../../../public/models/ship-wheel.glb) | The whole item | 191 KB | 12,650, 5,688, 656          | [Code](../../../scripts/models/sources/ship-wheel.ts) |

Its parts, which the game can move or show one at a time:

- `ship-wheel`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=ship-wheel>.

The numbers come from [its definition](../../../src/simulation/content/scenery/ship-wheel.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
