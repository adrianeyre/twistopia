<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Old Rattler

A long wooden Coaster that rattles out across the desert and back, through the bones of something bigger.

![Old Rattler](../../../public/pictures/blueprint-old-rattler.webp)

## In the game

|                    |                           |
| ------------------ | ------------------------- |
| Kind               | Wooden Coaster            |
| Room for           | 20 riders in a train      |
| Pieces of track    | 34                        |
| Excitement         | 7.7 out of 10             |
| Intensity          | 6.7 out of 10             |
| Nausea             | 3.5 out of 10             |
| Costs to build     | £16,971                   |
| First ticket price | £10.50                    |
| Research           | £1,400, after Timber Fang |

## Models

| File                                                                    | What it is           | Size   | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | -------------------------------------------------------------- |
| [`old-rattler-car`](../../../public/models/old-rattler-car.glb)         | One car of the train | 633 KB | 47,692, 11,484, 1,668       | [Code](../../../scripts/models/sources/old-rattler-car.ts)     |
| [`old-rattler-station`](../../../public/models/old-rattler-station.glb) | The station          | 881 KB | 62,992, 18,920, 3,742       | [Code](../../../scripts/models/sources/old-rattler-station.ts) |
| [`old-rattler-bones`](../../../public/models/old-rattler-bones.glb)     | Scenery on the track | 638 KB | 52,816, 15,906, 2,890       | [Code](../../../scripts/models/sources/old-rattler-bones.ts)   |

Its parts, which the game can move or show one at a time:

- `old-rattler-car`: `car`, `nose`, `tail`
- `old-rattler-station`: `static`
- `old-rattler-bones`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=old-rattler-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/old-rattler.json).

## More pictures

![Old Rattler in a park](../../../docs/screenshots/old-rattler.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
