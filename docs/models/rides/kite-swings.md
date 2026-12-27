<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Kite Swings

Seats for two hang under bright kites, which dip and soar as if the wind had caught them.

![Kite Swings](../../../public/pictures/ride-kite-swings.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `swing` engine |
| Size               | 5 by 5 tiles, 13.4 m high    |
| Room for           | 16 riders                    |
| One ride takes     | 78 seconds                   |
| Excitement         | 4.7 out of 10                |
| Intensity          | 3.7 out of 10                |
| Nausea             | 3.6 out of 10                |
| Costs to build     | £4,800                       |
| First ticket price | £6.50                        |
| Research           | £600, after Chair-o-Planes   |
| Light after dark   | Reaches 10 m                 |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`kite-swings`](../../../public/models/kite-swings.glb) | The whole Ride | 1740 KB | 141,724, 67,244, 5,760      | [Code](../../../scripts/models/sources/kite-swings.ts) |

Its parts, which the game can move or show one at a time:

- `kite-swings`: `static`, `ring`, `lift`, `chair-0`, `chair-1`, `chair-2`, `chair-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=kite-swings>.

The numbers come from [its definition](../../../src/simulation/content/rides/kite-swings.json).

## More pictures

![Kite Swings in a park](../../../docs/screenshots/kite-swings.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
