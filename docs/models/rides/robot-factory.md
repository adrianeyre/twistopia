<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Robot Factory

Ride three abreast past whirring arms and paint sprayers, and be there when the giant is switched on.

![Robot Factory](../../../public/pictures/ride-robot-factory.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `dark-ride` engine |
| Size               | 7 by 6 tiles, 15 m high          |
| Room for           | 21 riders                        |
| One ride takes     | 52.5 seconds                     |
| Excitement         | 5.6 out of 10                    |
| Intensity          | 2.8 out of 10                    |
| Nausea             | 1.8 out of 10                    |
| Costs to build     | £10,800                          |
| First ticket price | £8.50                            |
| Research           | £1,200, after Space Patrol       |
| Light after dark   | Reaches 13 m                     |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`robot-factory`](../../../public/models/robot-factory.glb) | The whole Ride | 2689 KB | 165,473, 63,387, 14,774     | [Code](../../../scripts/models/sources/robot-factory.ts) |

Its parts, which the game can move or show one at a time:

- `robot-factory`: `static`, `inside`, `car`, `door-left`, `door-right`, `inside-chassis`, `inside-welder`, `inside-forearm`, `inside-press`, `inside-cog`, `inside-painted-red`, `inside-painted-green`, `inside-sprayer`, `inside-giant`, `inside-giant-arm`, `inside-engineer`, `inside-singer`, `inside-singer-arm`, `inside-guitarist`, `inside-drummer`, `inside-beat`, `inside-dancer`, `inside-dog`, `inside-wag`, `inside-ball`, `inside-sweeper`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=robot-factory>.

The numbers come from [its definition](../../../src/simulation/content/rides/robot-factory.json).

## More pictures

![Robot Factory in a park](../../../docs/screenshots/robot-factory.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
