<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Ice Cave

Hop across the floes of a frozen lake, past a woolly mammoth who has been asleep for ages.

![Ice Cave](../../../public/pictures/ride-ice-cave.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `walk-through` engine |
| Size               | 7 by 6 tiles, 12 m high             |
| Room for           | 13 riders                           |
| One ride takes     | 89 seconds                          |
| Excitement         | 4.6 out of 10                       |
| Intensity          | 1.8 out of 10                       |
| Nausea             | 0.7 out of 10                       |
| Costs to build     | £6,100                              |
| First ticket price | £6.40                               |
| Research           | £800, after Snowmobiles             |
| Light after dark   | Reaches 13 m                        |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`ice-cave`](../../../public/models/ice-cave.glb) | The whole Ride | 2440 KB | 143,688, 57,602, 7,062      | [Code](../../../scripts/models/sources/ice-cave.ts) |

Its parts, which the game can move or show one at a time:

- `ice-cave`: `static`, `inside`, `inside-floe`, `inside-penguin`, `inside-slider`, `inside-tail`, `inside-gem`, `inside-snowflake`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=ice-cave>.

The numbers come from [its definition](../../../src/simulation/content/rides/ice-cave.json).

## More pictures

![Ice Cave in a park](../../../docs/screenshots/ice-cave.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
