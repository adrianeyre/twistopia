<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Lockers

Somewhere to leave a prize or a bag, so that there is an arm free for another.

![Lockers](../../../public/pictures/facility-lockers.webp)

## In the game

|                  |                             |
| ---------------- | --------------------------- |
| Size             | 1 by 1 tile, 2.8 m high     |
| Room for         | 3 at once                   |
| Costs to build   | £900                        |
| Research         | £150, after Souvenir Chalet |
| Light after dark | Reaches 4 m                 |

## Model

| File                                            | What it is         | Size   | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | ------------------ | ------ | --------------------------- | -------------------------------------------------- |
| [`lockers`](../../../public/models/lockers.glb) | The whole Facility | 216 KB | 14,488, 5,418, 344          | [Code](../../../scripts/models/sources/lockers.ts) |

Its parts, which the game can move or show one at a time:

- `lockers`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=lockers>.

The numbers come from [its definition](../../../src/simulation/content/facilities/lockers.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
