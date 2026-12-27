<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Phone Point

Flat phones send people home. A quick charge lets them stay a little longer.

![Phone Point](../../../public/pictures/facility-phone-point.webp)

## In the game

|                  |                          |
| ---------------- | ------------------------ |
| Size             | 1 by 1 tile, 3.6 m high  |
| Room for         | 4 at once                |
| Costs to build   | £850                     |
| Research         | £220, after Cash Machine |
| Light after dark | Reaches 5 m              |

## Model

| File                                                    | What it is         | Size  | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | ------------------ | ----- | --------------------------- | ------------------------------------------------------ |
| [`phone-point`](../../../public/models/phone-point.glb) | The whole Facility | 77 KB | 2,352, 1,554, 318           | [Code](../../../scripts/models/sources/phone-point.ts) |

Its parts, which the game can move or show one at a time:

- `phone-point`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=phone-point>.

The numbers come from [its definition](../../../src/simulation/content/facilities/phone-point.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
