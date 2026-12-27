<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bench

Somewhere to sit down for a moment.

![Bench](../../../public/pictures/facility-bench.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Size           | 1 by 1 tile, 1.1 m high |
| Room for       | 3 at once               |
| Costs to build | £120                    |
| Research       | Unlocked from the start |

## Model

| File                                        | What it is         | Size  | Triangles, from near to far | Made by                                          |
| ------------------------------------------- | ------------------ | ----- | --------------------------- | ------------------------------------------------ |
| [`bench`](../../../public/models/bench.glb) | The whole Facility | 74 KB | 5,288, 1,532, 232           | [Code](../../../scripts/models/sources/bench.ts) |

Its parts, which the game can move or show one at a time:

- `bench`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bench>.

The numbers come from [its definition](../../../src/simulation/content/facilities/bench.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
