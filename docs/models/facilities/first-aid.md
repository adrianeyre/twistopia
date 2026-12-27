<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# First Aid

A nurse helps Visitors who feel ill.

![First Aid](../../../public/pictures/facility-first-aid.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Size             | 1 by 1 tile, 3.3 m high |
| Room for         | 3 at once               |
| Costs to build   | £1,500                  |
| Research         | £250, after Toilets     |
| Light after dark | Reaches 5 m             |

## Model

| File                                                | What it is         | Size   | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | ------------------ | ------ | --------------------------- | ---------------------------------------------------- |
| [`first-aid`](../../../public/models/first-aid.glb) | The whole Facility | 191 KB | 9,172, 3,404, 472           | [Code](../../../scripts/models/sources/first-aid.ts) |

Its parts, which the game can move or show one at a time:

- `first-aid`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=first-aid>.

The numbers come from [its definition](../../../src/simulation/content/facilities/first-aid.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
