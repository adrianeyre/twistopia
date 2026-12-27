<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Runaway Ore

Loose ore wagons plunge under the ground, up through the works and down again.

![Runaway Ore](../../../public/pictures/blueprint-runaway-ore.webp)

## In the game

|                    |                          |
| ------------------ | ------------------------ |
| Kind               | Mine Train               |
| Room for           | 20 riders in a train     |
| Pieces of track    | 46                       |
| Excitement         | 6.7 out of 10            |
| Intensity          | 5.5 out of 10            |
| Nausea             | 4.1 out of 10            |
| Costs to build     | £16,063                  |
| First ticket price | £10                      |
| Research           | £1,400, after Gold Gulch |

## Models

| File                                                                    | What it is           | Size    | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | -------------------------------------------------------------- |
| [`runaway-ore-car`](../../../public/models/runaway-ore-car.glb)         | One car of the train | 346 KB  | 25,068, 7,744, 776          | [Code](../../../scripts/models/sources/runaway-ore-car.ts)     |
| [`runaway-ore-station`](../../../public/models/runaway-ore-station.glb) | The station          | 1032 KB | 69,800, 25,764, 7,624       | [Code](../../../scripts/models/sources/runaway-ore-station.ts) |
| [`runaway-ore-works`](../../../public/models/runaway-ore-works.glb)     | Scenery on the track | 430 KB  | 22,548, 12,260, 3,668       | [Code](../../../scripts/models/sources/runaway-ore-works.ts)   |

Its parts, which the game can move or show one at a time:

- `runaway-ore-car`: `car`, `nose`
- `runaway-ore-station`: `static`
- `runaway-ore-works`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=runaway-ore-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/runaway-ore.json).

## More pictures

![Runaway Ore in a park](../../../docs/screenshots/runaway-ore.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
