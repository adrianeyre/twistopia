<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Cannon Run

Three cannon shots, each harder than the last, over the ramparts and through a barrel roll.

![Cannon Run](../../../public/pictures/blueprint-cannon-run.webp)

## In the game

|                    |                         |
| ------------------ | ----------------------- |
| Kind               | Launched Coaster        |
| Room for           | 16 riders in a train    |
| Pieces of track    | 49                      |
| Excitement         | 8.7 out of 10           |
| Intensity          | 7.6 out of 10           |
| Nausea             | 5.1 out of 10           |
| Costs to build     | £31,801                 |
| First ticket price | £16                     |
| Research           | £2,200, after Ion Burst |

## Models

| File                                                                  | What it is           | Size   | Triangles, from near to far | Made by                                                       |
| --------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | ------------------------------------------------------------- |
| [`cannon-run-car`](../../../public/models/cannon-run-car.glb)         | One car of the train | 452 KB | 39,708, 10,944, 1,808       | [Code](../../../scripts/models/sources/cannon-run-car.ts)     |
| [`cannon-run-station`](../../../public/models/cannon-run-station.glb) | The station          | 806 KB | 61,648, 19,204, 5,512       | [Code](../../../scripts/models/sources/cannon-run-station.ts) |
| [`cannon-run-cannon`](../../../public/models/cannon-run-cannon.glb)   | Scenery on the track | 828 KB | 73,104, 17,568, 3,400       | [Code](../../../scripts/models/sources/cannon-run-cannon.ts)  |

Its parts, which the game can move or show one at a time:

- `cannon-run-car`: `car`, `nose`
- `cannon-run-station`: `static`
- `cannon-run-cannon`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=cannon-run-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/cannon-run.json).

## More pictures

![Cannon Run in a park](../../../docs/screenshots/cannon-run.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
