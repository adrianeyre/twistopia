<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Land Train

Hop aboard a very long sausage dog on wheels, who trots along any road you lay.

![Land Train](../../../public/pictures/ride-land-train.webp)

## In the game

|                    |                                  |
| ------------------ | -------------------------------- |
| Kind               | Ride with the `transport` engine |
| Size               | 7 by 3 tiles, 6.2 m high         |
| Room for           | 36 riders                        |
| One ride takes     | 39 seconds                       |
| Excitement         | 2.7 out of 10                    |
| Intensity          | 0.6 out of 10                    |
| Nausea             | 0.4 out of 10                    |
| Costs to build     | £3,800                           |
| First ticket price | £4                               |
| Research           | £320, after Tractor Trail        |
| Light after dark   | Reaches 10 m                     |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`land-train`](../../../public/models/land-train.glb) | The whole Ride | 1624 KB | 118,810, 43,276, 9,066      | [Code](../../../scripts/models/sources/land-train.ts) |

Its parts, which the game can move or show one at a time:

- `land-train`: `static`, `head`, `body-0`, `body-1`, `tail`, `wheel`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=land-train>.

The numbers come from [its definition](../../../src/simulation/content/rides/land-train.json).

## More pictures

![Land Train in a park](../../../docs/screenshots/land-train.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
