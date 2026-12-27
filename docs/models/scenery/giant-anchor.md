<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Giant Anchor

A rusty anchor with its chain, sunk into the sand.

![Giant Anchor](../../../public/pictures/scenery-giant-anchor.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Goes           | On the ground           |
| Size           | 1 by 1 tile, 3.2 m high |
| Costs to build | £70                     |

## Model

| File                                                      | What it is     | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------- |
| [`giant-anchor`](../../../public/models/giant-anchor.glb) | The whole item | 229 KB | 17,710, 5,307, 1,072        | [Code](../../../scripts/models/sources/giant-anchor.ts) |

Its parts, which the game can move or show one at a time:

- `giant-anchor`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=giant-anchor>.

The numbers come from [its definition](../../../src/simulation/content/scenery/giant-anchor.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
