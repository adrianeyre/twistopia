<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Whip

Tin baths clatter round the old gold town, then crack like a whip at both ends.

![Whip](../../../public/pictures/ride-whip.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `spinner` engine |
| Size               | 5 by 4 tiles, 7.8 m high       |
| Room for           | 20 riders                      |
| One ride takes     | 58 seconds                     |
| Excitement         | 4.3 out of 10                  |
| Intensity          | 3.8 out of 10                  |
| Nausea             | 2.9 out of 10                  |
| Costs to build     | £3,200                         |
| First ticket price | £5.20                          |
| Research           | £320, after Gallopers          |
| Light after dark   | Reaches 11 m                   |

## Model

| File                                      | What it is     | Size    | Triangles, from near to far | Made by                                         |
| ----------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------- |
| [`whip`](../../../public/models/whip.glb) | The whole Ride | 1211 KB | 95,298, 34,190, 6,820       | [Code](../../../scripts/models/sources/whip.ts) |

Its parts, which the game can move or show one at a time:

- `whip`: `static`, `bath-0`, `bath-1`, `bath-2`, `bath-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=whip>.

The numbers come from [its definition](../../../src/simulation/content/rides/whip.json).

## More pictures

![Whip in a park](../../../docs/screenshots/whip.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
