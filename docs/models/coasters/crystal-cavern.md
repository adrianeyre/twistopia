<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Crystal Cavern

Climb up through the dark rock, then rush through a cavern of glowing crystals.

![Crystal Cavern](../../../public/pictures/blueprint-crystal-cavern.webp)

## In the game

|                    |                          |
| ------------------ | ------------------------ |
| Kind               | Mine Train               |
| Room for           | 20 riders in a train     |
| Pieces of track    | 44                       |
| Excitement         | 6.1 out of 10            |
| Intensity          | 4.4 out of 10            |
| Nausea             | 2.9 out of 10            |
| Costs to build     | £17,932                  |
| First ticket price | £9.50                    |
| Research           | £1,200, after Gold Gulch |

## Models

| File                                                                          | What it is           | Size    | Triangles, from near to far | Made by                                                           |
| ----------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ----------------------------------------------------------------- |
| [`crystal-cavern-car`](../../../public/models/crystal-cavern-car.glb)         | One car of the train | 274 KB  | 21,110, 5,406, 666          | [Code](../../../scripts/models/sources/crystal-cavern-car.ts)     |
| [`crystal-cavern-station`](../../../public/models/crystal-cavern-station.glb) | The station          | 1109 KB | 43,182, 17,346, 2,720       | [Code](../../../scripts/models/sources/crystal-cavern-station.ts) |

Its parts, which the game can move or show one at a time:

- `crystal-cavern-car`: `car`, `nose`
- `crystal-cavern-station`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=crystal-cavern-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/crystal-cavern.json).

## More pictures

![Crystal Cavern in a park](../../../docs/screenshots/crystal-cavern.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
