<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Magic Rugs

Four to a rug, with cushions and tassels. Sail up past the tiled tower and the lamps of the bazaar.

![Magic Rugs](../../../public/pictures/ride-magic-rugs.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `arm-lifter` engine |
| Size               | 5 by 5 tiles, 11.8 m high         |
| Room for           | 24 riders                         |
| One ride takes     | 78 seconds                        |
| Excitement         | 4.8 out of 10                     |
| Intensity          | 2 out of 10                       |
| Nausea             | 2.4 out of 10                     |
| Costs to build     | £5,600                            |
| First ticket price | £7.20                             |
| Research           | £520, after Bumblebees            |
| Light after dark   | Reaches 12 m                      |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`magic-rugs`](../../../public/models/magic-rugs.glb) | The whole Ride | 1828 KB | 105,972, 46,778, 10,318     | [Code](../../../scripts/models/sources/magic-rugs.ts) |

Its parts, which the game can move or show one at a time:

- `magic-rugs`: `static`, `hub`, `arm`, `car-0`, `car-1`, `car-2`, `curl-front`, `curl-back`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=magic-rugs>.

The numbers come from [its definition](../../../src/simulation/content/rides/magic-rugs.json).

## More pictures

![Magic Rugs in a park](../../../docs/screenshots/magic-rugs.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
