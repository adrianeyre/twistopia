<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Gravity Drum

Stand against the wall of a giant drum. It spins, the drum skin drops away, and nobody falls!

![Gravity Drum](../../../public/pictures/ride-gravity-drum.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Kind               | Ride with the `thrill` engine |
| Size               | 6 by 6 tiles, 12 m high       |
| Room for           | 18 riders                     |
| One ride takes     | 66 seconds                    |
| Excitement         | 6.2 out of 10                 |
| Intensity          | 6.5 out of 10                 |
| Nausea             | 6.9 out of 10                 |
| Costs to build     | £6,900                        |
| First ticket price | £8.80                         |
| Research           | £780, after Waltzer           |
| Light after dark   | Reaches 12 m                  |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`gravity-drum`](../../../public/models/gravity-drum.glb) | The whole Ride | 1453 KB | 104,096, 39,132, 8,852      | [Code](../../../scripts/models/sources/gravity-drum.ts) |

Its parts, which the game can move or show one at a time:

- `gravity-drum`: `static`, `arm`, `drum`, `skin`, `ram`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=gravity-drum>.

The numbers come from [its definition](../../../src/simulation/content/rides/gravity-drum.json).

## More pictures

![Gravity Drum in a park](../../../docs/screenshots/gravity-drum.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
