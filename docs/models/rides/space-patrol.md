<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Space Patrol

Pilot a twirling saucer past moon aliens and tumbling asteroids, and mind the wormhole.

![Space Patrol](../../../public/pictures/ride-space-patrol.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `dark-ride` engine |
| Size               | 7 by 6 tiles, 16.5 m high        |
| Room for           | 16 riders                        |
| One ride takes     | 68 seconds                       |
| Excitement         | 5.5 out of 10                    |
| Intensity          | 3.4 out of 10                    |
| Nausea             | 3.6 out of 10                    |
| Costs to build     | £9,000                           |
| First ticket price | £8.50                            |
| Research           | £1,000, after Candy Works        |
| Light after dark   | Reaches 13 m                     |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`space-patrol`](../../../public/models/space-patrol.glb) | The whole Ride | 2348 KB | 162,015, 56,595, 11,582     | [Code](../../../scripts/models/sources/space-patrol.ts) |

Its parts, which the game can move or show one at a time:

- `space-patrol`: `static`, `inside`, `car`, `door-left`, `door-right`, `inside-rocket`, `inside-flame`, `inside-controller`, `inside-dish`, `inside-alien`, `inside-rover`, `inside-asteroid`, `inside-asteroid-small`, `inside-ringed`, `inside-comet`, `inside-astronaut`, `inside-satellite`, `inside-spark`, `inside-mothership`, `inside-cow`, `inside-beam`, `inside-pilot`, `inside-ring`, `inside-galaxy`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=space-patrol>.

The numbers come from [its definition](../../../src/simulation/content/rides/space-patrol.json).

## More pictures

![Space Patrol in a park](../../../docs/screenshots/space-patrol.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
