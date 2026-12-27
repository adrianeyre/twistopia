<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Paddle Steamer

Take the upper deck of a river steamer, as its great red paddles churn round a canal you dig.

![Paddle Steamer](../../../public/pictures/ride-paddle-steamer.webp)

## In the game

|                    |                                       |
| ------------------ | ------------------------------------- |
| Kind               | Ride with the `transport` engine      |
| Size               | 8 by 5 tiles, 8.2 m high              |
| Room for           | 40 riders                             |
| One ride takes     | 70 seconds                            |
| Excitement         | 4 out of 10                           |
| Intensity          | 0.9 out of 10                         |
| Nausea             | 0.6 out of 10                         |
| Costs to build     | £15,200                               |
| First ticket price | £6                                    |
| Research           | £1,750, after Swan Boats and Monorail |
| Light after dark   | Reaches 13 m                          |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`paddle-steamer`](../../../public/models/paddle-steamer.glb) | The whole Ride | 1956 KB | 132,694, 49,544, 12,648     | [Code](../../../scripts/models/sources/paddle-steamer.ts) |

Its parts, which the game can move or show one at a time:

- `paddle-steamer`: `static`, `steamer`, `paddle`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=paddle-steamer>.

The numbers come from [its definition](../../../src/simulation/content/rides/paddle-steamer.json).

## More pictures

![Paddle Steamer in a park](../../../docs/screenshots/paddle-steamer.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
