<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Gingerbread House

Iced walls, a chocolate roof and a door that somebody has nibbled.

![Gingerbread House](../../../public/pictures/scenery-gingerbread-house.webp)

## In the game

|                  |                          |
| ---------------- | ------------------------ |
| Goes             | On the ground            |
| Size             | 2 by 2 tiles, 5.6 m high |
| Costs to build   | £320                     |
| Light after dark | Reaches 7 m              |

## Model

| File                                                                | What it is     | Size   | Triangles, from near to far | Made by                                                      |
| ------------------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------------ |
| [`gingerbread-house`](../../../public/models/gingerbread-house.glb) | The whole item | 857 KB | 67,232, 28,332, 1,010       | [Code](../../../scripts/models/sources/gingerbread-house.ts) |

Its parts, which the game can move or show one at a time:

- `gingerbread-house`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=gingerbread-house>.

The numbers come from [its definition](../../../src/simulation/content/scenery/gingerbread-house.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
