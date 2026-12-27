<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Sawmill Sprint

Hollowed logs race through a working sawmill, then twist twice over their own track in a quick wooden dash.

![Sawmill Sprint](../../../public/pictures/blueprint-sawmill-sprint.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Wooden Coaster       |
| Room for           | 20 riders in a train |
| Pieces of track    | 36                   |
| Excitement         | 6 out of 10          |
| Intensity          | 5.4 out of 10        |
| Nausea             | 3 out of 10          |
| Costs to build     | £13,670              |
| First ticket price | £9.50                |
| Research           | £950, after wooden   |

## Models

| File                                                                          | What it is           | Size   | Triangles, from near to far | Made by                                                           |
| ----------------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | ----------------------------------------------------------------- |
| [`sawmill-sprint-car`](../../../public/models/sawmill-sprint-car.glb)         | One car of the train | 344 KB | 28,344, 7,404, 856          | [Code](../../../scripts/models/sources/sawmill-sprint-car.ts)     |
| [`sawmill-sprint-station`](../../../public/models/sawmill-sprint-station.glb) | The station          | 800 KB | 50,032, 15,952, 2,588       | [Code](../../../scripts/models/sources/sawmill-sprint-station.ts) |
| [`sawmill-sprint-mill`](../../../public/models/sawmill-sprint-mill.glb)       | Scenery on the track | 436 KB | 23,508, 9,132, 3,324        | [Code](../../../scripts/models/sources/sawmill-sprint-mill.ts)    |

Its parts, which the game can move or show one at a time:

- `sawmill-sprint-car`: `car`, `nose`, `tail`
- `sawmill-sprint-station`: `static`
- `sawmill-sprint-mill`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=sawmill-sprint-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/sawmill-sprint.json).

## More pictures

![Sawmill Sprint in a park](../../../docs/screenshots/sawmill-sprint.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
