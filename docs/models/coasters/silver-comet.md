<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Silver Comet

A gleaming steel Coaster with a loop, a corkscrew and a trail of small hills.

![Silver Comet](../../../public/pictures/blueprint-silver-comet.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Steel Coaster        |
| Room for           | 20 riders in a train |
| Pieces of track    | 41                   |
| Excitement         | 9.1 out of 10        |
| Intensity          | 8.6 out of 10        |
| Nausea             | 6.1 out of 10        |
| Costs to build     | £33,015              |
| First ticket price | £14                  |
| Research           | £1,600, after steel  |

## Models

| File                                                                      | What it is           | Size    | Triangles, from near to far | Made by                                                         |
| ------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | --------------------------------------------------------------- |
| [`silver-comet-car`](../../../public/models/silver-comet-car.glb)         | One car of the train | 408 KB  | 35,876, 9,236, 1,192        | [Code](../../../scripts/models/sources/silver-comet-car.ts)     |
| [`silver-comet-station`](../../../public/models/silver-comet-station.glb) | The station          | 1013 KB | 68,248, 26,192, 7,556       | [Code](../../../scripts/models/sources/silver-comet-station.ts) |

Its parts, which the game can move or show one at a time:

- `silver-comet-car`: `car`, `nose`, `tail`
- `silver-comet-station`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=silver-comet-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/silver-comet.json).

## More pictures

![Silver Comet in a park](../../../docs/screenshots/silver-comet.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
