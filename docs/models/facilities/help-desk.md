<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Help Desk

Somebody kind listens to complaints, puts things right and explains the park.

![Help Desk](../../../public/pictures/facility-help-desk.webp)

## In the game

|                  |                       |
| ---------------- | --------------------- |
| Size             | 1 by 1 tile, 4 m high |
| Room for         | 2 at once             |
| Costs to build   | £1,100                |
| Research         | £200, after Park Map  |
| Light after dark | Reaches 5 m           |

## Model

| File                                                | What it is         | Size   | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | ------------------ | ------ | --------------------------- | ---------------------------------------------------- |
| [`help-desk`](../../../public/models/help-desk.glb) | The whole Facility | 245 KB | 17,916, 6,391, 720          | [Code](../../../scripts/models/sources/help-desk.ts) |

Its parts, which the game can move or show one at a time:

- `help-desk`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=help-desk>.

The numbers come from [its definition](../../../src/simulation/content/facilities/help-desk.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
