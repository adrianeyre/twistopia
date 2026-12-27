<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Ship's Cannon

An iron cannon on its wooden carriage, with a pile of shot.

![Ship's Cannon](../../../public/pictures/scenery-ship-cannon.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 1.2 m high |
| Costs to build | £85                     |

## Model

| File                                                    | What it is     | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`ship-cannon`](../../../public/models/ship-cannon.glb) | The whole item | 178 KB | 13,388, 4,856, 1,336        | [Code](../../../scripts/models/sources/ship-cannon.ts) |

Its parts, which the game can move or show one at a time:

- `ship-cannon`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=ship-cannon>.

The numbers come from [its definition](../../../src/simulation/content/scenery/ship-cannon.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
