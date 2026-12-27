<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Soft Play Barn

Bounce along the hay, clamber over the foam logs and slide down among the squashy farm animals.

![Soft Play Barn](../../../public/pictures/ride-soft-play-barn.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `route` engine |
| Size               | 6 by 5 tiles, 11.5 m high    |
| Room for           | 12 riders                    |
| One ride takes     | 35.8 seconds                 |
| Excitement         | 3.3 out of 10                |
| Intensity          | 1.3 out of 10                |
| Nausea             | 0.7 out of 10                |
| Costs to build     | £3,000                       |
| First ticket price | £3.60                        |
| Research           | £400, after Ball Pit Fort    |
| Light after dark   | Reaches 10 m                 |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`soft-play-barn`](../../../public/models/soft-play-barn.glb) | The whole Ride | 1982 KB | 145,386, 42,940, 6,136      | [Code](../../../scripts/models/sources/soft-play-barn.ts) |

Its parts, which the game can move or show one at a time:

- `soft-play-barn`: `static`, `cow-head`, `ducks`, `hen`, `hen-two`, `hen-three`, `vane`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=soft-play-barn>.

The numbers come from [its definition](../../../src/simulation/content/rides/soft-play-barn.json).

## More pictures

![Soft Play Barn in a park](../../../docs/screenshots/soft-play-barn.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
