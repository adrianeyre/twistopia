<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Castle Wheel

Take a seat in your own little turret and look down on the drawbridge, the moat and the park.

![Castle Wheel](../../../public/pictures/ride-castle-wheel.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `big-wheel` engine |
| Size               | 8 by 5 tiles, 21.3 m high        |
| Room for           | 32 riders                        |
| One ride takes     | 74 seconds                       |
| Excitement         | 4.4 out of 10                    |
| Intensity          | 1.9 out of 10                    |
| Nausea             | 1.4 out of 10                    |
| Costs to build     | £7,600                           |
| First ticket price | £7.50                            |
| Research           | £780, after Balloon Wheel        |
| Light after dark   | Reaches 13 m                     |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`castle-wheel`](../../../public/models/castle-wheel.glb) | The whole Ride | 2385 KB | 162,736, 74,048, 10,872     | [Code](../../../scripts/models/sources/castle-wheel.ts) |

Its parts, which the game can move or show one at a time:

- `castle-wheel`: `static`, `wheel`, `cabin-0`, `cabin-1`, `cabin-2`, `cabin-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=castle-wheel>.

The numbers come from [its definition](../../../src/simulation/content/rides/castle-wheel.json).

## More pictures

![Castle Wheel in a park](../../../docs/screenshots/castle-wheel.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
