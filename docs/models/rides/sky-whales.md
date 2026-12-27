<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Sky Whales

Gentle giants that swim through the clouds, with room for the whole family on every back.

![Sky Whales](../../../public/pictures/ride-sky-whales.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `arm-lifter` engine |
| Size               | 6 by 6 tiles, 11.5 m high         |
| Room for           | 24 riders                         |
| One ride takes     | 88 seconds                        |
| Excitement         | 4.7 out of 10                     |
| Intensity          | 1.4 out of 10                     |
| Nausea             | 1.5 out of 10                     |
| Costs to build     | £7,200                            |
| First ticket price | £8                                |
| Research           | £850, after Magic Rugs            |
| Light after dark   | Reaches 13 m                      |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`sky-whales`](../../../public/models/sky-whales.glb) | The whole Ride | 1960 KB | 171,310, 60,366, 10,136     | [Code](../../../scripts/models/sources/sky-whales.ts) |

Its parts, which the game can move or show one at a time:

- `sky-whales`: `static`, `hub`, `arm`, `car-0`, `car-1`, `car-2`, `fin-left`, `fin-right`, `tail`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=sky-whales>.

The numbers come from [its definition](../../../src/simulation/content/rides/sky-whales.json).

## More pictures

![Sky Whales in a park](../../../docs/screenshots/sky-whales.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
