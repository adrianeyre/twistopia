<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Drinking Fountain

Free water for thirsty Visitors. It does less than a drink from a Stall.

![Drinking Fountain](../../../public/pictures/facility-drinking-fountain.webp)

## In the game

|                |                         |
| -------------- | ----------------------- |
| Size           | 1 by 1 tile, 1.9 m high |
| Room for       | 3 at once               |
| Costs to build | £450                    |
| Research       | £80, after Toilets      |

## Model

| File                                                                | What it is         | Size   | Triangles, from near to far | Made by                                                      |
| ------------------------------------------------------------------- | ------------------ | ------ | --------------------------- | ------------------------------------------------------------ |
| [`drinking-fountain`](../../../public/models/drinking-fountain.glb) | The whole Facility | 130 KB | 7,528, 3,026, 514           | [Code](../../../scripts/models/sources/drinking-fountain.ts) |

Its parts, which the game can move or show one at a time:

- `drinking-fountain`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=drinking-fountain>.

The numbers come from [its definition](../../../src/simulation/content/facilities/drinking-fountain.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
