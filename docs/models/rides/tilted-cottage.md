<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Tilted Cottage

Nothing is level in this crooked little house. Balls roll uphill, and a bear has slept through it all.

![Tilted Cottage](../../../public/pictures/ride-tilted-cottage.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `walk-through` engine |
| Size               | 6 by 6 tiles, 13 m high             |
| Room for           | 13 riders                           |
| One ride takes     | 88 seconds                          |
| Excitement         | 3.7 out of 10                       |
| Intensity          | 1.8 out of 10                       |
| Nausea             | 1.6 out of 10                       |
| Costs to build     | £3,900                              |
| First ticket price | £4.60                               |
| Research           | £700, after Fun House               |
| Light after dark   | Reaches 13 m                        |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`tilted-cottage`](../../../public/models/tilted-cottage.glb) | The whole Ride | 2509 KB | 173,392, 65,440, 4,570      | [Code](../../../scripts/models/sources/tilted-cottage.ts) |

Its parts, which the game can move or show one at a time:

- `tilted-cottage`: `static`, `weathercock`, `smoke`, `inside`, `inside-ball`, `inside-lamp`, `inside-pendulum`, `inside-bear`, `inside-rocker`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=tilted-cottage>.

The numbers come from [its definition](../../../src/simulation/content/rides/tilted-cottage.json).

## More pictures

![Tilted Cottage in a park](../../../docs/screenshots/tilted-cottage.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
