<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# River Rapids

Spin down a wild mountain river in a round boat. No two trips are the same.

![River Rapids](../../../public/pictures/ride-river-rapids.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `water` engine |
| Size               | 12 by 10 tiles, 9 m high     |
| Room for           | 36 riders                    |
| One ride takes     | 55 seconds                   |
| Excitement         | 6.8 out of 10                |
| Intensity          | 5.2 out of 10                |
| Nausea             | 3.6 out of 10                |
| Costs to build     | £21,000                      |
| First ticket price | £8                           |
| Research           | £2,000, after Log Flume      |
| Light after dark   | Reaches 18 m                 |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`river-rapids`](../../../public/models/river-rapids.glb) | The whole Ride | 3015 KB | 164,336, 52,246, 10,348     | [Code](../../../scripts/models/sources/river-rapids.ts) |

Its parts, which the game can move or show one at a time:

- `river-rapids`: `static`, `boat-0`, `boat-1`, `boat-2`, `wave`, `spray-0`, `spray-1`, `spray-2`, `foam-0`, `foam-1`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=river-rapids>.

The numbers come from [its definition](../../../src/simulation/content/rides/river-rapids.json).

## More pictures

![River Rapids in a park](../../../docs/screenshots/river-rapids.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
