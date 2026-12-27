<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Time Capsule

The whole theatre turns to carry you from an inventor's study to the dinosaurs, and on to the far future.

![Time Capsule](../../../public/pictures/ride-time-capsule.webp)

## In the game

|                    |                                         |
| ------------------ | --------------------------------------- |
| Kind               | Ride with the `show` engine             |
| Size               | 7 by 8 tiles, 12.9 m high               |
| Room for           | 14 riders                               |
| One ride takes     | 98 seconds                              |
| Excitement         | 5 out of 10                             |
| Intensity          | 1.7 out of 10                           |
| Nausea             | 1.6 out of 10                           |
| Costs to build     | £7,200                                  |
| First ticket price | £6.50                                   |
| Research           | £1,100, after 4D Cinema and Dino Valley |
| Light after dark   | Reaches 15 m                            |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`time-capsule`](../../../public/models/time-capsule.glb) | The whole Ride | 3288 KB | 174,252, 93,347, 25,454     | [Code](../../../scripts/models/sources/time-capsule.ts) |

Its parts, which the game can move or show one at a time:

- `time-capsule`: `static`, `hour-hand`, `minute-hand`, `gear-large`, `gear-small`, `hourglass`, `inside`, `inside-platform`, `inside-professor`, `inside-machine`, `inside-ring-a`, `inside-ring-b`, `inside-core`, `inside-lever`, `inside-pendulum`, `inside-longneck`, `inside-rex`, `inside-rex-jaw`, `inside-hatchling`, `inside-pterosaur`, `inside-ember`, `inside-vortex`, `inside-clock`, `inside-hand`, `inside-robot`, `inside-robot-arm`, `inside-flyer-red`, `inside-flyer-blue`, `inside-hologram`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=time-capsule>.

The numbers come from [its definition](../../../src/simulation/content/rides/time-capsule.json).

## More pictures

![Time Capsule in a park](../../../docs/screenshots/time-capsule.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
