<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Viking Longboat

Two crews sit back to back behind their shields as a dragon ship surges over the waves.

![Viking Longboat](../../../public/pictures/ride-viking-longboat.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `pendulum` engine |
| Size               | 8 by 4 tiles, 12.6 m high       |
| Room for           | 24 riders                       |
| One ride takes     | 76 seconds                      |
| Excitement         | 5.8 out of 10                   |
| Intensity          | 5.2 out of 10                   |
| Nausea             | 5 out of 10                     |
| Costs to build     | £8,600                          |
| First ticket price | £9                              |
| Research           | £950, after Pirate Galleon      |
| Light after dark   | Reaches 12 m                    |

## Model

| File                                                            | What it is     | Size    | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------------- |
| [`viking-longboat`](../../../public/models/viking-longboat.glb) | The whole Ride | 2210 KB | 149,486, 70,466, 8,240      | [Code](../../../scripts/models/sources/viking-longboat.ts) |

Its parts, which the game can move or show one at a time:

- `viking-longboat`: `static`, `swing`, `cradle`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=viking-longboat>.

The numbers come from [its definition](../../../src/simulation/content/rides/viking-longboat.json).

## More pictures

![Viking Longboat in a park](../../../docs/screenshots/viking-longboat.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
