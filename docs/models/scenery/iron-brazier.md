<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Iron Brazier

A basket of glowing coals on a twisted iron post.

![Iron Brazier](../../../public/pictures/scenery-iron-brazier.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | On the ground           |
| Size             | 1 by 1 tile, 3.7 m high |
| Costs to build   | £50                     |
| Light after dark | Reaches 9 m             |

## Model

| File                                                      | What it is     | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------- |
| [`iron-brazier`](../../../public/models/iron-brazier.glb) | The whole item | 207 KB | 13,152, 5,086, 892          | [Code](../../../scripts/models/sources/iron-brazier.ts) |

Its parts, which the game can move or show one at a time:

- `iron-brazier`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=iron-brazier>.

The numbers come from [its definition](../../../src/simulation/content/scenery/iron-brazier.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
