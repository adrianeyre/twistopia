<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Lily Pond

A still pool with giant lily pads and pink flowers.

![Lily Pond](../../../public/pictures/scenery-lily-pond.webp)

## In the game

|                |                       |
| -------------- | --------------------- |
| Goes           | On the ground         |
| Size           | 1 by 1 tile, 1 m high |
| Costs to build | £80                   |

## Model

| File                                                | What it is     | Size   | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------ | --------------------------- | ---------------------------------------------------- |
| [`lily-pond`](../../../public/models/lily-pond.glb) | The whole item | 217 KB | 17,482, 4,404, 680          | [Code](../../../scripts/models/sources/lily-pond.ts) |

Its parts, which the game can move or show one at a time:

- `lily-pond`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=lily-pond>.

The numbers come from [its definition](../../../src/simulation/content/scenery/lily-pond.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
