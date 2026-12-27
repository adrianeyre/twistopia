<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Foot Spa

Warm bubbles for tired feet. Slow Visitors walk faster for the rest of the day.

![Foot Spa](../../../public/pictures/facility-foot-spa.webp)

## In the game

|                  |                          |
| ---------------- | ------------------------ |
| Size             | 1 by 1 tile, 2.9 m high  |
| Room for         | 3 at once                |
| Costs to build   | £980                     |
| Research         | £210, after Picnic Table |
| Light after dark | Reaches 4 m              |

## Model

| File                                              | What it is         | Size   | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | ------------------ | ------ | --------------------------- | --------------------------------------------------- |
| [`foot-spa`](../../../public/models/foot-spa.glb) | The whole Facility | 164 KB | 9,792, 3,812, 806           | [Code](../../../scripts/models/sources/foot-spa.ts) |

Its parts, which the game can move or show one at a time:

- `foot-spa`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=foot-spa>.

The numbers come from [its definition](../../../src/simulation/content/facilities/foot-spa.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
