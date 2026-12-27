<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Alien Plant

It has three eyes, and it is as curious about you as you are about it.

![Alien Plant](../../../public/pictures/scenery-alien-plant.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 3.2 m high |
| Costs to build | £65                     |

## Model

| File                                                    | What it is     | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`alien-plant`](../../../public/models/alien-plant.glb) | The whole item | 227 KB | 17,516, 4,542, 966          | [Code](../../../scripts/models/sources/alien-plant.ts) |

Its parts, which the game can move or show one at a time:

- `alien-plant`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=alien-plant>.

The numbers come from [its definition](../../../src/simulation/content/scenery/alien-plant.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
