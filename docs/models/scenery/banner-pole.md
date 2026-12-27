<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Banner Pole

A long banner in red and blue, with a golden tower on it.

![Banner Pole](../../../public/pictures/scenery-banner-pole.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 5.6 m high |
| Costs to build | £65                     |

## Model

| File                                                    | What it is     | Size  | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ----- | --------------------------- | ------------------------------------------------------ |
| [`banner-pole`](../../../public/models/banner-pole.glb) | The whole item | 95 KB | 4,496, 2,100, 384           | [Code](../../../scripts/models/sources/banner-pole.ts) |

Its parts, which the game can move or show one at a time:

- `banner-pole`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=banner-pole>.

The numbers come from [its definition](../../../src/simulation/content/scenery/banner-pole.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
