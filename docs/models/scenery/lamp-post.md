<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Lamp Post

An old-fashioned park lamp.

![Lamp Post](../../../public/pictures/scenery-lamp-post.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | On the ground           |
| Size             | 1 by 1 tile, 4.4 m high |
| Costs to build   | £35                     |
| Light after dark | Reaches 9 m             |

## Model

| File                                                | What it is     | Size  | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ----- | --------------------------- | ---------------------------------------------------- |
| [`lamp-post`](../../../public/models/lamp-post.glb) | The whole item | 41 KB | 2,404, 1,068, 328           | [Code](../../../scripts/models/sources/lamp-post.ts) |

Its parts, which the game can move or show one at a time:

- `lamp-post`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=lamp-post>.

The numbers come from [its definition](../../../src/simulation/content/scenery/lamp-post.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
