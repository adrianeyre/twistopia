<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Recycling Point

Visitors go further to use it than a bin, and the park is paid for what they bring.

![Recycling Point](../../../public/pictures/facility-recycling-point.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Size           | 1 by 1 tile, 2.3 m high |
| Room for       | 45 at once              |
| Costs to build | £340                    |
| Research       | £100, after Bin         |

## Model

| File                                                            | What it is         | Size   | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | ------------------ | ------ | --------------------------- | ---------------------------------------------------------- |
| [`recycling-point`](../../../public/models/recycling-point.glb) | The whole Facility | 199 KB | 13,770, 5,657, 681          | [Code](../../../scripts/models/sources/recycling-point.ts) |

Its parts, which the game can move or show one at a time:

- `recycling-point`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=recycling-point>.

The numbers come from [its definition](../../../src/simulation/content/facilities/recycling-point.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
