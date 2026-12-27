<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bin

Keeps rubbish off the paths until a cleaner empties it.

![Bin](../../../public/pictures/facility-bin.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Size           | 1 by 1 tile, 1.2 m high |
| Room for       | 20 at once              |
| Costs to build | £60                     |
| Research       | Unlocked from the start |

## Model

| File                                    | What it is         | Size  | Triangles, from near to far | Made by                                        |
| --------------------------------------- | ------------------ | ----- | --------------------------- | ---------------------------------------------- |
| [`bin`](../../../public/models/bin.glb) | The whole Facility | 74 KB | 4,852, 1,676, 308           | [Code](../../../scripts/models/sources/bin.ts) |

Its parts, which the game can move or show one at a time:

- `bin`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bin>.

The numbers come from [its definition](../../../src/simulation/content/facilities/bin.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
