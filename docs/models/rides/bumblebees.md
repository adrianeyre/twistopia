<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bumblebees

Buzz round the hive on a fuzzy bee, and pull the lever to fly up among the flowers.

![Bumblebees](../../../public/pictures/ride-bumblebees.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `arm-lifter` engine |
| Size               | 4 by 4 tiles, 7 m high            |
| Room for           | 16 riders                         |
| One ride takes     | 62 seconds                        |
| Excitement         | 3.8 out of 10                     |
| Intensity          | 1.6 out of 10                     |
| Nausea             | 1.8 out of 10                     |
| Costs to build     | £3,000                            |
| First ticket price | £5                                |
| Research           | £300, after Gallopers             |
| Light after dark   | Reaches 9 m                       |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`bumblebees`](../../../public/models/bumblebees.glb) | The whole Ride | 1490 KB | 131,920, 48,646, 8,582      | [Code](../../../scripts/models/sources/bumblebees.ts) |

Its parts, which the game can move or show one at a time:

- `bumblebees`: `static`, `hub`, `arm`, `car-0`, `car-1`, `wing-left`, `wing-right`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bumblebees>.

The numbers come from [its definition](../../../src/simulation/content/rides/bumblebees.json).

## More pictures

![Bumblebees in a park](../../../docs/screenshots/bumblebees.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
