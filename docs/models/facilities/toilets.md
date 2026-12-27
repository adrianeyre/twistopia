<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Toilets

A small tiled block with room for six people.

![Toilets](../../../public/pictures/facility-toilets.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Size             | 1 by 1 tile, 3.4 m high |
| Room for         | 6 at once               |
| Costs to build   | £1,200                  |
| Research         | Unlocked from the start |
| Light after dark | Reaches 5 m             |

## Model

| File                                            | What it is         | Size   | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | ------------------ | ------ | --------------------------- | -------------------------------------------------- |
| [`toilets`](../../../public/models/toilets.glb) | The whole Facility | 324 KB | 16,380, 4,172, 570          | [Code](../../../scripts/models/sources/toilets.ts) |

Its parts, which the game can move or show one at a time:

- `toilets`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=toilets>.

The numbers come from [its definition](../../../src/simulation/content/facilities/toilets.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
