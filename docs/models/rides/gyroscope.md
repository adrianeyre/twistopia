<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Gyroscope

Three golden rings turn inside each other, each its own way, with you tumbling in the very middle.

![Gyroscope](../../../public/pictures/ride-gyroscope.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Kind               | Ride with the `thrill` engine |
| Size               | 5 by 6 tiles, 10 m high       |
| Room for           | 10 riders                     |
| One ride takes     | 64 seconds                    |
| Excitement         | 7.3 out of 10                 |
| Intensity          | 7.2 out of 10                 |
| Nausea             | 7.6 out of 10                 |
| Costs to build     | £9,900                        |
| First ticket price | £11                           |
| Research           | £1,500, after Catapult        |
| Light after dark   | Reaches 12 m                  |

## Model

| File                                                | What it is     | Size    | Triangles, from near to far | Made by                                              |
| --------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------- |
| [`gyroscope`](../../../public/models/gyroscope.glb) | The whole Ride | 2169 KB | 118,672, 49,098, 8,462      | [Code](../../../scripts/models/sources/gyroscope.ts) |

Its parts, which the game can move or show one at a time:

- `gyroscope`: `static`, `gangway`, `outer`, `middle`, `inner`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=gyroscope>.

The numbers come from [its definition](../../../src/simulation/content/rides/gyroscope.json).

## More pictures

![Gyroscope in a park](../../../docs/screenshots/gyroscope.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
