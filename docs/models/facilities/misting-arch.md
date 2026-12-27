<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Misting Arch

Cool mist for hot Visitors on sunny days.

![Misting Arch](../../../public/pictures/facility-misting-arch.webp)

## In the game

|                |                               |
| -------------- | ----------------------------- |
| Size           | 1 by 1 tile, 3.4 m high       |
| Room for       | 3 at once                     |
| Costs to build | £640                          |
| Research       | £130, after Drinking Fountain |

## Model

| File                                                      | What it is         | Size   | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | ------------------ | ------ | --------------------------- | ------------------------------------------------------- |
| [`misting-arch`](../../../public/models/misting-arch.glb) | The whole Facility | 204 KB | 16,608, 2,228, 224          | [Code](../../../scripts/models/sources/misting-arch.ts) |

Its parts, which the game can move or show one at a time:

- `misting-arch`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=misting-arch>.

The numbers come from [its definition](../../../src/simulation/content/facilities/misting-arch.json).

[Facilities](../README.md#facilities) · [All models](../README.md)
