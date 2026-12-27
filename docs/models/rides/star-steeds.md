<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Star Steeds

Winged horses that soar in a wave under a dome of stars, with moon seats for two.

![Star Steeds](../../../public/pictures/ride-star-steeds.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `carousel` engine |
| Size               | 6 by 6 tiles, 11.6 m high       |
| Room for           | 24 riders                       |
| One ride takes     | 95 seconds                      |
| Excitement         | 4.7 out of 10                   |
| Intensity          | 2.2 out of 10                   |
| Nausea             | 2 out of 10                     |
| Costs to build     | £6,800                          |
| First ticket price | £7.50                           |
| Research           | £750, after Sea Horses          |
| Light after dark   | Reaches 13 m                    |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`star-steeds`](../../../public/models/star-steeds.glb) | The whole Ride | 1711 KB | 140,728, 61,090, 7,794      | [Code](../../../scripts/models/sources/star-steeds.ts) |

Its parts, which the game can move or show one at a time:

- `star-steeds`: `static`, `deck`, `mount-0`, `mount-1`, `mount-2`, `mount-3`, `pole`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=star-steeds>.

The numbers come from [its definition](../../../src/simulation/content/rides/star-steeds.json).

## More pictures

![Star Steeds in a park](../../../docs/screenshots/star-steeds.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
