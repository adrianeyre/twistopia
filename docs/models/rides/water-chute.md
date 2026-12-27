<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Water Chute

A grand old boat for twelve climbs to the pavilion, then skims down the chute into the lagoon.

![Water Chute](../../../public/pictures/ride-water-chute.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `water` engine |
| Size               | 8 by 12 tiles, 17.5 m high   |
| Room for           | 48 riders                    |
| One ride takes     | 41 seconds                   |
| Excitement         | 6.6 out of 10                |
| Intensity          | 5.4 out of 10                |
| Nausea             | 2.6 out of 10                |
| Costs to build     | £17,600                      |
| First ticket price | £8                           |
| Research           | £1,700, after Log Flume      |
| Light after dark   | Reaches 19 m                 |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`water-chute`](../../../public/models/water-chute.glb) | The whole Ride | 2907 KB | 188,108, 66,950, 14,632     | [Code](../../../scripts/models/sources/water-chute.ts) |

Its parts, which the game can move or show one at a time:

- `water-chute`: `static`, `wave`, `spray-0`, `spray-1`, `spray-2`, `foam-0`, `foam-1`, `boat-0`, `boat-1`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=water-chute>.

The numbers come from [its definition](../../../src/simulation/content/rides/water-chute.json).

## More pictures

![Water Chute in a park](../../../docs/screenshots/water-chute.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
