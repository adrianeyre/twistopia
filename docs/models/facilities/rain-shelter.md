<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Rain Shelter

A dry place to wait for the rain to stop, with a cup of good cheer.

![Rain Shelter](../../../public/pictures/facility-rain-shelter.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Size             | 1 by 1 tile, 3.3 m high |
| Room for         | 4 at once               |
| Costs to build   | £480                    |
| Research         | £110, after Bench       |
| Light after dark | Reaches 5 m             |

## Model

| File                                                      | What it is         | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | ------------------ | ------ | --------------------------- | ------------------------------------------------------- |
| [`rain-shelter`](../../../public/models/rain-shelter.glb) | The whole Facility | 211 KB | 10,230, 5,802, 324          | [Code](../../../scripts/models/sources/rain-shelter.ts) |

Its parts, which the game can move or show one at a time:

- `rain-shelter`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=rain-shelter>.

The numbers come from [its definition](../../../src/simulation/content/facilities/rain-shelter.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
