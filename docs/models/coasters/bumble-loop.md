<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bumble Loop

Busy bees buzz round a figure of eight and straight through the middle of their own hive.

![Bumble Loop](../../../public/pictures/blueprint-bumble-loop.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Junior Coaster       |
| Room for           | 12 riders in a train |
| Pieces of track    | 27                   |
| Excitement         | 3.8 out of 10        |
| Intensity          | 2.5 out of 10        |
| Nausea             | 1.8 out of 10        |
| Costs to build     | £5,786               |
| First ticket price | £5                   |
| Research           | £350, after junior   |

## Models

| File                                                                    | What it is           | Size   | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | -------------------------------------------------------------- |
| [`bumble-loop-car`](../../../public/models/bumble-loop-car.glb)         | One car of the train | 364 KB | 31,570, 8,796, 1,522        | [Code](../../../scripts/models/sources/bumble-loop-car.ts)     |
| [`bumble-loop-station`](../../../public/models/bumble-loop-station.glb) | The station          | 966 KB | 60,152, 27,128, 4,912       | [Code](../../../scripts/models/sources/bumble-loop-station.ts) |
| [`bumble-loop-hive`](../../../public/models/bumble-loop-hive.glb)       | Scenery on the track | 746 KB | 55,662, 19,710, 2,290       | [Code](../../../scripts/models/sources/bumble-loop-hive.ts)    |

Its parts, which the game can move or show one at a time:

- `bumble-loop-car`: `car`, `nose`, `tail`
- `bumble-loop-station`: `static`
- `bumble-loop-hive`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bumble-loop-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/bumble-loop.json).

## More pictures

![Bumble Loop in a park](../../../docs/screenshots/bumble-loop.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
