<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Flower Bed

A low bed of bright summer flowers.

![Flower Bed](../../../public/pictures/scenery-flower-bed.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 0.6 m high |
| Costs to build | £18                     |

## Model

| File                                                  | What it is     | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------ | --------------------------- | ----------------------------------------------------- |
| [`flower-bed`](../../../public/models/flower-bed.glb) | The whole item | 132 KB | 6,200, 3,266, 206           | [Code](../../../scripts/models/sources/flower-bed.ts) |

Its parts, which the game can move or show one at a time:

- `flower-bed`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=flower-bed>.

The numbers come from [its definition](../../../src/simulation/content/scenery/flower-bed.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
