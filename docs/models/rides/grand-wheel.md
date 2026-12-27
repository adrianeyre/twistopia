<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Grand Wheel

A towering white wheel that never stops turning. See the whole park from the top.

![Grand Wheel](../../../public/pictures/ride-grand-wheel.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `big-wheel` engine |
| Size               | 12 by 5 tiles, 36 m high         |
| Room for           | 64 riders                        |
| One ride takes     | 154 seconds                      |
| Excitement         | 5.4 out of 10                    |
| Intensity          | 2.2 out of 10                    |
| Nausea             | 1.3 out of 10                    |
| Costs to build     | £14,500                          |
| First ticket price | £10                              |
| Research           | £1,400, after Balloon Wheel      |
| Light after dark   | Reaches 18 m                     |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`grand-wheel`](../../../public/models/grand-wheel.glb) | The whole Ride | 2021 KB | 159,092, 85,688, 12,748     | [Code](../../../scripts/models/sources/grand-wheel.ts) |

Its parts, which the game can move or show one at a time:

- `grand-wheel`: `static`, `wheel`, `cabin-0`, `cabin-1`, `cabin-2`, `cabin-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=grand-wheel>.

The numbers come from [its definition](../../../src/simulation/content/rides/grand-wheel.json).

## More pictures

![Grand Wheel in a park](../../../docs/screenshots/grand-wheel.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
