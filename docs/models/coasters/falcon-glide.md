<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Falcon Glide

A long, graceful flight that stoops past the cliffs and wheels round the tower of an old falconer.

![Falcon Glide](../../../public/pictures/blueprint-falcon-glide.webp)

## In the game

|                    |                         |
| ------------------ | ----------------------- |
| Kind               | Flying Coaster          |
| Room for           | 12 riders in a train    |
| Pieces of track    | 40                      |
| Excitement         | 9.2 out of 10           |
| Intensity          | 8.2 out of 10           |
| Nausea             | 4.9 out of 10           |
| Costs to build     | £46,360                 |
| First ticket price | £18.50                  |
| Research           | £3,000, after Sky Manta |

## Models

| File                                                                      | What it is           | Size    | Triangles, from near to far | Made by                                                         |
| ------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | --------------------------------------------------------------- |
| [`falcon-glide-car`](../../../public/models/falcon-glide-car.glb)         | One car of the train | 719 KB  | 57,528, 14,730, 1,782       | [Code](../../../scripts/models/sources/falcon-glide-car.ts)     |
| [`falcon-glide-station`](../../../public/models/falcon-glide-station.glb) | The station          | 1226 KB | 74,492, 22,648, 6,212       | [Code](../../../scripts/models/sources/falcon-glide-station.ts) |
| [`falcon-glide-cliffs`](../../../public/models/falcon-glide-cliffs.glb)   | Scenery on the track | 1392 KB | 102,192, 22,306, 8,444      | [Code](../../../scripts/models/sources/falcon-glide-cliffs.ts)  |
| [`falcon-glide-tower`](../../../public/models/falcon-glide-tower.glb)     | Scenery on the track | 1204 KB | 78,688, 17,412, 6,220       | [Code](../../../scripts/models/sources/falcon-glide-tower.ts)   |

Its parts, which the game can move or show one at a time:

- `falcon-glide-car`: `car`, `nose`, `tail`
- `falcon-glide-station`: `static`
- `falcon-glide-cliffs`: `static`
- `falcon-glide-tower`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=falcon-glide-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/falcon-glide.json).

## More pictures

![Falcon Glide in a park](../../../docs/screenshots/falcon-glide.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
