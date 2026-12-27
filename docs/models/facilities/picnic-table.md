<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Picnic Table

Visitors with something to eat or drink sit here to enjoy it.

![Picnic Table](../../../public/pictures/facility-picnic-table.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Size           | 1 by 1 tile, 2.9 m high |
| Room for       | 4 at once               |
| Costs to build | £220                    |
| Research       | £80, after Bench        |

## Model

| File                                                      | What it is         | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | ------------------ | ------ | --------------------------- | ------------------------------------------------------- |
| [`picnic-table`](../../../public/models/picnic-table.glb) | The whole Facility | 111 KB | 4,710, 1,922, 312           | [Code](../../../scripts/models/sources/picnic-table.ts) |

Its parts, which the game can move or show one at a time:

- `picnic-table`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=picnic-table>.

The numbers come from [its definition](../../../src/simulation/content/facilities/picnic-table.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
