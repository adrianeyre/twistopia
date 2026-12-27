<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Lantern Bollard

A low lantern that lights the edge of a path.

![Lantern Bollard](../../../public/pictures/scenery-lantern-bollard.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Goes             | On the ground           |
| Size             | 1 by 1 tile, 1.2 m high |
| Costs to build   | £30                     |
| Light after dark | Reaches 6 m             |

## Model

| File                                                            | What it is     | Size  | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------- | ----- | --------------------------- | ---------------------------------------------------------- |
| [`lantern-bollard`](../../../public/models/lantern-bollard.glb) | The whole item | 62 KB | 4,736, 1,808, 96            | [Code](../../../scripts/models/sources/lantern-bollard.ts) |

Its parts, which the game can move or show one at a time:

- `lantern-bollard`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=lantern-bollard>.

The numbers come from [its definition](../../../src/simulation/content/scenery/lantern-bollard.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
