<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Dino Valley

Jeeps bump through a lost valley, where the nests are hatching and the volcano is awake.

![Dino Valley](../../../public/pictures/ride-dino-valley.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `dark-ride` engine |
| Size               | 8 by 6 tiles, 11 m high          |
| Room for           | 28 riders                        |
| One ride takes     | 77 seconds                       |
| Excitement         | 5.8 out of 10                    |
| Intensity          | 4.4 out of 10                    |
| Nausea             | 2 out of 10                      |
| Costs to build     | £9,800                           |
| First ticket price | £9                               |
| Research           | £1,100, after Ghost Manor        |
| Light after dark   | Reaches 13 m                     |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`dino-valley`](../../../public/models/dino-valley.glb) | The whole Ride | 2914 KB | 161,812, 64,450, 17,018     | [Code](../../../scripts/models/sources/dino-valley.ts) |

Its parts, which the game can move or show one at a time:

- `dino-valley`: `static`, `inside`, `car`, `door-left`, `door-right`, `inside-hatchling`, `inside-mother-neck`, `inside-horned-head`, `inside-horned-jaw`, `inside-calf`, `inside-long-neck`, `inside-tail`, `inside-flyer`, `inside-wing-left`, `inside-wing-right`, `inside-ember`, `inside-smoke`, `inside-runner`, `inside-tyrant`, `inside-tyrant-jaw`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=dino-valley>.

The numbers come from [its definition](../../../src/simulation/content/rides/dino-valley.json).

## More pictures

![Dino Valley in a park](../../../docs/screenshots/dino-valley.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
