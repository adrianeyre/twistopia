<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Lantern Wheel

Paper lanterns drift up into the sky, turning slowly to show you every side of the park.

![Lantern Wheel](../../../public/pictures/ride-lantern-wheel.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `big-wheel` engine |
| Size               | 7 by 4 tiles, 21 m high          |
| Room for           | 40 riders                        |
| One ride takes     | 94 seconds                       |
| Excitement         | 4.5 out of 10                    |
| Intensity          | 2 out of 10                      |
| Nausea             | 1.9 out of 10                    |
| Costs to build     | £6,800                           |
| First ticket price | £7.50                            |
| Research           | £700, after Balloon Wheel        |
| Light after dark   | Reaches 14 m                     |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`lantern-wheel`](../../../public/models/lantern-wheel.glb) | The whole Ride | 2180 KB | 183,796, 78,716, 8,626      | [Code](../../../scripts/models/sources/lantern-wheel.ts) |

Its parts, which the game can move or show one at a time:

- `lantern-wheel`: `static`, `wheel`, `cabin-0`, `cabin-1`, `cabin-2`, `cabin-3`, `cabin-4`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=lantern-wheel>.

The numbers come from [its definition](../../../src/simulation/content/rides/lantern-wheel.json).

## More pictures

![Lantern Wheel in a park](../../../docs/screenshots/lantern-wheel.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
