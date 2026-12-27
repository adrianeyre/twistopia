<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Cash Machine

Visitors who are nearly out of money take out some more to spend.

![Cash Machine](../../../public/pictures/facility-cash-machine.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Size             | 1 by 1 tile, 3.1 m high |
| Room for         | 2 at once               |
| Costs to build   | £1,600                  |
| Research         | £240, after Park Map    |
| Light after dark | Reaches 5 m             |

## Model

| File                                                      | What it is         | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | ------------------ | ------ | --------------------------- | ------------------------------------------------------- |
| [`cash-machine`](../../../public/models/cash-machine.glb) | The whole Facility | 145 KB | 9,102, 2,930, 188           | [Code](../../../scripts/models/sources/cash-machine.ts) |

Its parts, which the game can move or show one at a time:

- `cash-machine`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=cash-machine>.

The numbers come from [its definition](../../../src/simulation/content/facilities/cash-machine.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
