<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Dragon Drift

Ride below an eastern dragon as it winds from side to side through a sky of paper lanterns.

![Dragon Drift](../../../public/pictures/blueprint-dragon-drift.webp)

## In the game

|                    |                      |
| ------------------ | -------------------- |
| Kind               | Flying Coaster       |
| Room for           | 12 riders in a train |
| Pieces of track    | 48                   |
| Excitement         | 9.1 out of 10        |
| Intensity          | 7.8 out of 10        |
| Nausea             | 7.4 out of 10        |
| Costs to build     | £41,723              |
| First ticket price | £16                  |
| Research           | £2,400, after Zephyr |

## Models

| File                                                                        | What it is           | Size    | Triangles, from near to far | Made by                                                          |
| --------------------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ---------------------------------------------------------------- |
| [`dragon-drift-car`](../../../public/models/dragon-drift-car.glb)           | One car of the train | 516 KB  | 39,224, 11,618, 1,766       | [Code](../../../scripts/models/sources/dragon-drift-car.ts)      |
| [`dragon-drift-station`](../../../public/models/dragon-drift-station.glb)   | The station          | 1778 KB | 131,096, 36,912, 7,796      | [Code](../../../scripts/models/sources/dragon-drift-station.ts)  |
| [`dragon-drift-lanterns`](../../../public/models/dragon-drift-lanterns.glb) | Scenery on the track | 1834 KB | 126,726, 44,298, 7,924      | [Code](../../../scripts/models/sources/dragon-drift-lanterns.ts) |

Its parts, which the game can move or show one at a time:

- `dragon-drift-car`: `car`, `nose`, `tail`
- `dragon-drift-station`: `static`
- `dragon-drift-lanterns`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=dragon-drift-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/dragon-drift.json).

## More pictures

![Dragon Drift in a park](../../../docs/screenshots/dragon-drift.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
