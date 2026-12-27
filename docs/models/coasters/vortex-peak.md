<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Vortex Peak

Bobsleighs spiral down round a frozen mountain, then twist upside down three times.

![Vortex Peak](../../../public/pictures/blueprint-vortex-peak.webp)

## In the game

|                    |                            |
| ------------------ | -------------------------- |
| Kind               | Steel Coaster              |
| Room for           | 20 riders in a train       |
| Pieces of track    | 41                         |
| Excitement         | 9.2 out of 10              |
| Intensity          | 8.6 out of 10              |
| Nausea             | 6.7 out of 10              |
| Costs to build     | £37,918                    |
| First ticket price | £15.50                     |
| Research           | £2,000, after Silver Comet |

## Models

| File                                                                      | What it is           | Size    | Triangles, from near to far | Made by                                                         |
| ------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | --------------------------------------------------------------- |
| [`vortex-peak-car`](../../../public/models/vortex-peak-car.glb)           | One car of the train | 369 KB  | 34,004, 8,156, 916          | [Code](../../../scripts/models/sources/vortex-peak-car.ts)      |
| [`vortex-peak-station`](../../../public/models/vortex-peak-station.glb)   | The station          | 971 KB  | 66,280, 20,124, 2,968       | [Code](../../../scripts/models/sources/vortex-peak-station.ts)  |
| [`vortex-peak-mountain`](../../../public/models/vortex-peak-mountain.glb) | Scenery on the track | 1644 KB | 38,868, 10,102, 1,712       | [Code](../../../scripts/models/sources/vortex-peak-mountain.ts) |

Its parts, which the game can move or show one at a time:

- `vortex-peak-car`: `car`, `nose`
- `vortex-peak-station`: `static`
- `vortex-peak-mountain`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=vortex-peak-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/vortex-peak.json).

## More pictures

![Vortex Peak in a park](../../../docs/screenshots/vortex-peak.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
