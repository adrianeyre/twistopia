<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Quiet Room

A calm place for Visitors who have had enough. They come out feeling better.

![Quiet Room](../../../public/pictures/facility-quiet-room.webp)

## In the game

|                  |                         |
| ---------------- | ----------------------- |
| Size             | 1 by 1 tile, 3.9 m high |
| Room for         | 4 at once               |
| Costs to build   | £1,300                  |
| Research         | £210, after First Aid   |
| Light after dark | Reaches 4 m             |

## Model

| File                                                  | What it is         | Size   | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | ------------------ | ------ | --------------------------- | ----------------------------------------------------- |
| [`quiet-room`](../../../public/models/quiet-room.glb) | The whole Facility | 214 KB | 11,506, 3,206, 526          | [Code](../../../scripts/models/sources/quiet-room.ts) |

Its parts, which the game can move or show one at a time:

- `quiet-room`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=quiet-room>.

The numbers come from [its definition](../../../src/simulation/content/facilities/quiet-room.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
