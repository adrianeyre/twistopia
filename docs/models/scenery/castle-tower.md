<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Castle Tower

A round tower with torches at its door and a flag at the very top.

![Castle Tower](../../../public/pictures/scenery-castle-tower.webp)

## In the game

|                  |                          |
| ---------------- | ------------------------ |
| Goes             | On the ground            |
| Size             | 2 by 2 tiles, 9.5 m high |
| Costs to build   | £340                     |
| Light after dark | Reaches 8 m              |

## Model

| File                                                      | What it is     | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------ | --------------------------- | ------------------------------------------------------- |
| [`castle-tower`](../../../public/models/castle-tower.glb) | The whole item | 750 KB | 30,814, 13,758, 1,942       | [Code](../../../scripts/models/sources/castle-tower.ts) |

Its parts, which the game can move or show one at a time:

- `castle-tower`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=castle-tower>.

The numbers come from [its definition](../../../src/simulation/content/scenery/castle-tower.json).

[Scenery](../README.md#scenery) · [All models](../README.md)
