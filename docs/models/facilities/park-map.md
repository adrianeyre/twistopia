<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Park Map

Shows Visitors the Rides that are too far away to see.

![Park Map](../../../public/pictures/facility-park-map.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Size             | 1 by 1 tile, 2.4 m high |
| Room for         | 3 at once               |
| Costs to build   | £200                    |
| Research         | £200, after Toilets     |
| Light after dark | Reaches 4 m             |

## Model

| File                                              | What it is         | Size   | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | ------------------ | ------ | --------------------------- | --------------------------------------------------- |
| [`park-map`](../../../public/models/park-map.glb) | The whole Facility | 131 KB | 6,804, 2,565, 216           | [Code](../../../scripts/models/sources/park-map.ts) |

Its parts, which the game can move or show one at a time:

- `park-map`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=park-map>.

The numbers come from [its definition](../../../src/simulation/content/facilities/park-map.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
