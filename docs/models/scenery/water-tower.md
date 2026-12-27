<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Water Tower

A leaky wooden tank on tall legs, with a wind pump beside it.

![Water Tower](../../../public/pictures/scenery-water-tower.webp)

## In the game

|                |                          |
| -------------- | ------------------------ |
| Goes           | On the ground            |
| Size           | 2 by 2 tiles, 7.7 m high |
| Costs to build | £300                     |

## Model

| File                                                    | What it is     | Size   | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------ |
| [`water-tower`](../../../public/models/water-tower.glb) | The whole item | 341 KB | 21,966, 7,936, 1,424        | [Code](../../../scripts/models/sources/water-tower.ts) |

Its parts, which the game can move or show one at a time:

- `water-tower`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=water-tower>.

The numbers come from [its definition](../../../src/simulation/content/scenery/water-tower.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
