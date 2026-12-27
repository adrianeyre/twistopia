<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Monsoon

The rains have come. Race the flood through the jungle, then fall down the steps of a lost temple.

![Monsoon](../../../public/pictures/blueprint-monsoon.webp)

## In the game

|                    |                                             |
| ------------------ | ------------------------------------------- |
| Kind               | Water Coaster                               |
| Room for           | 12 riders in a train                        |
| Pieces of track    | 48                                          |
| Excitement         | 8.7 out of 10                               |
| Intensity          | 7.4 out of 10                               |
| Nausea             | 4.7 out of 10                               |
| Costs to build     | £32,538                                     |
| First ticket price | £17                                         |
| Research           | £2,800, after Kraken Splash and Tidal Twist |

## Models

| File                                                            | What it is           | Size    | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------------- | ------- | --------------------------- | ---------------------------------------------------------- |
| [`monsoon-car`](../../../public/models/monsoon-car.glb)         | One car of the train | 549 KB  | 46,744, 13,944, 1,578       | [Code](../../../scripts/models/sources/monsoon-car.ts)     |
| [`monsoon-station`](../../../public/models/monsoon-station.glb) | The station          | 1228 KB | 86,000, 28,680, 6,628       | [Code](../../../scripts/models/sources/monsoon-station.ts) |
| [`monsoon-temple`](../../../public/models/monsoon-temple.glb)   | Scenery on the track | 2642 KB | 182,736, 60,276, 6,712      | [Code](../../../scripts/models/sources/monsoon-temple.ts)  |

Its parts, which the game can move or show one at a time:

- `monsoon-car`: `car`, `nose`, `tail`
- `monsoon-station`: `static`
- `monsoon-temple`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=monsoon-car>.

The numbers come from [its definition](../../../src/simulation/content/blueprints/monsoon.json).

## More pictures

![Monsoon in a park](../../../docs/screenshots/monsoon.jpg)

[Roller coasters](../README.md#roller-coasters) · [All models](../README.md)
