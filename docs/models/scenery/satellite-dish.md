<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Satellite Dish

It listens to the stars all day, and to the radio at night.

![Satellite Dish](../../../public/pictures/scenery-satellite-dish.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 3.4 m high |
| Costs to build | £95                     |

## Model

| File                                                          | What it is     | Size   | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------ | --------------------------- | --------------------------------------------------------- |
| [`satellite-dish`](../../../public/models/satellite-dish.glb) | The whole item | 157 KB | 9,418, 3,778, 524           | [Code](../../../scripts/models/sources/satellite-dish.ts) |

Its parts, which the game can move or show one at a time:

- `satellite-dish`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=satellite-dish>.

The numbers come from [its definition](../../../src/simulation/content/scenery/satellite-dish.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
