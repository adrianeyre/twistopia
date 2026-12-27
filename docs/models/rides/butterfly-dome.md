<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Butterfly Dome

A warm garden under glass, where a waterfall feeds the stream and butterflies as wide as your arm drift by.

![Butterfly Dome](../../../public/pictures/ride-butterfly-dome.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `walk-through` engine |
| Size               | 7 by 7 tiles, 12 m high             |
| Room for           | 14 riders                           |
| One ride takes     | 93 seconds                          |
| Excitement         | 3.1 out of 10                       |
| Intensity          | 0.4 out of 10                       |
| Nausea             | 0.1 out of 10                       |
| Costs to build     | £4,800                              |
| First ticket price | £4.40                               |
| Research           | £750, after Hedge Maze              |
| Light after dark   | Reaches 14 m                        |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`butterfly-dome`](../../../public/models/butterfly-dome.glb) | The whole Ride | 2791 KB | 169,796, 79,164, 12,842     | [Code](../../../scripts/models/sources/butterfly-dome.ts) |

Its parts, which the game can move or show one at a time:

- `butterfly-dome`: `static`, `flyer-blue`, `wing-blue-left`, `wing-blue-right`, `flyer-orange`, `wing-orange-left`, `wing-orange-right`, `flyer-pink`, `wing-pink-left`, `wing-pink-right`, `giant`, `giant-left`, `giant-right`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=butterfly-dome>.

The numbers come from [its definition](../../../src/simulation/content/rides/butterfly-dome.json).

## More pictures

![Butterfly Dome in a park](../../../docs/screenshots/butterfly-dome.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
