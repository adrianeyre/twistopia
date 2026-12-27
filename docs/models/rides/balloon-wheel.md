<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Balloon Wheel

Eight hot-air balloons that rise over the park, one basket at a time.

![Balloon Wheel](../../../public/pictures/ride-balloon-wheel.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `big-wheel` engine |
| Size               | 6 by 4 tiles, 19.2 m high        |
| Room for           | 32 riders                        |
| One ride takes     | 74 seconds                       |
| Excitement         | 4 out of 10                      |
| Intensity          | 2 out of 10                      |
| Nausea             | 1.6 out of 10                    |
| Costs to build     | £4,800                           |
| First ticket price | £6.50                            |
| Research           | £550, after Mini Wheel           |
| Light after dark   | Reaches 12 m                     |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`balloon-wheel`](../../../public/models/balloon-wheel.glb) | The whole Ride | 1567 KB | 143,948, 47,498, 9,042      | [Code](../../../scripts/models/sources/balloon-wheel.ts) |

Its parts, which the game can move or show one at a time:

- `balloon-wheel`: `static`, `wheel`, `cabin-0`, `cabin-1`, `cabin-2`, `cabin-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=balloon-wheel>.

The numbers come from [its definition](../../../src/simulation/content/rides/balloon-wheel.json).

## More pictures

![Balloon Wheel in a park](../../../docs/screenshots/balloon-wheel.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
