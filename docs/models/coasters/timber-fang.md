<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Timber Fang

A wooden Coaster with a steep first drop and three banked turns.

![Timber Fang](../../../public/pictures/blueprint-timber-fang.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Wooden Coaster               |
| Room for           | 20 riders in a train         |
| Pieces of track    | 33                           |
| Excitement         | 7.5 out of 10                |
| Intensity          | 6.6 out of 10                |
| Nausea             | 4.2 out of 10                |
| Costs to build     | £15,031                      |
| First ticket price | £11                          |
| Research           | £1,500, after Pirate Galleon |

## Models

| File                                                                    | What it is           | Size   | Triangles, from near to far | Made by                                                        |
| ----------------------------------------------------------------------- | -------------------- | ------ | --------------------------- | -------------------------------------------------------------- |
| [`timber-fang-car`](../../../public/models/timber-fang-car.glb)         | One car of the train | 422 KB | 37,460, 8,936, 952          | [Code](../../../scripts/models/sources/timber-fang-car.ts)     |
| [`timber-fang-station`](../../../public/models/timber-fang-station.glb) | The station          | 677 KB | 44,176, 13,956, 3,532       | [Code](../../../scripts/models/sources/timber-fang-station.ts) |

Its parts, which the game can move or show one at a time:

- `timber-fang-car`: `car`, `nose`
- `timber-fang-station`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=timber-fang-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/timber-fang.json).

## More pictures

![Timber Fang in a park](../../../docs/screenshots/timber-fang-close-up.jpg)

![Timber Fang in a park](../../../docs/screenshots/timber-fang-distant.jpg)

![Timber Fang in a park](../../../docs/screenshots/timber-fang-night.jpg)

![Timber Fang in a park](../../../docs/screenshots/timber-fang-on-ride.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
