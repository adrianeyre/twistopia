<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Tube Slide

Share a rubber ring for two, ride up the belt, and whirl down a bright twisting slide.

![Tube Slide](../../../public/pictures/ride-tube-slide.webp)

## In the game

|                    |                                                |
| ------------------ | ---------------------------------------------- |
| Kind               | Ride with the `water` engine                   |
| Size               | 8 by 8 tiles, 12.6 m high                      |
| Room for           | 10 riders                                      |
| One ride takes     | 38 seconds                                     |
| Excitement         | 6 out of 10                                    |
| Intensity          | 4.4 out of 10                                  |
| Nausea             | 3.2 out of 10                                  |
| Costs to build     | £12,400                                        |
| First ticket price | £7.50                                          |
| Research           | £1,200, after Mat Racer and Jungle Cruise Raft |
| Light after dark   | Reaches 15 m                                   |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`tube-slide`](../../../public/models/tube-slide.glb) | The whole Ride | 2040 KB | 142,916, 50,624, 12,152     | [Code](../../../scripts/models/sources/tube-slide.ts) |

Its parts, which the game can move or show one at a time:

- `tube-slide`: `static`, `wave`, `spray-0`, `spray-1`, `spray-2`, `foam-0`, `foam-1`, `boat-0`, `boat-1`, `boat-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=tube-slide>.

The numbers come from [its definition](../../../src/simulation/content/rides/tube-slide.json).

## More pictures

![Tube Slide in a park](../../../docs/screenshots/tube-slide.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
