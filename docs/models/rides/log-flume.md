<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Log Flume

Float through the sawmill in a hollow log, climb the hill, then plunge into the mill pond.

![Log Flume](../../../public/pictures/ride-log-flume.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `water` engine     |
| Size               | 12 by 6 tiles, 13 m high         |
| Room for           | 20 riders                        |
| One ride takes     | 45 seconds                       |
| Excitement         | 6.2 out of 10                    |
| Intensity          | 4.6 out of 10                    |
| Nausea             | 2.4 out of 10                    |
| Costs to build     | £14,500                          |
| First ticket price | £7                               |
| Research           | £1,400, after Jungle Cruise Raft |
| Light after dark   | Reaches 17 m                     |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`log-flume`](../../../public/models/log-flume.glb) | The whole Ride | 2919 KB | 164,346, 49,724, 13,654     | [Code](../../../scripts/models/sources/log-flume.ts) |

Its parts, which the game can move or show one at a time:

- `log-flume`: `static`, `boat-0`, `boat-1`, `boat-2`, `wave`, `spray-0`, `spray-1`, `spray-2`, `foam-0`, `foam-1`, `wheel`, `saw`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=log-flume>.

The numbers come from [its definition](../../../src/simulation/content/rides/log-flume.json).

## More pictures

![Log Flume in a park](../../../docs/screenshots/log-flume.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
