<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Breakdance Floor

Lace up a giant trainer and spin on records, on a floor that tips to the beat of the boombox.

![Breakdance Floor](../../../public/pictures/ride-breakdance-floor.webp)

## In the game

|                    |                                     |
| ------------------ | ----------------------------------- |
| Kind               | Ride with the `spinner` engine      |
| Size               | 6 by 6 tiles, 10 m high             |
| Room for           | 32 riders                           |
| One ride takes     | 72 seconds                          |
| Excitement         | 7.1 out of 10                       |
| Intensity          | 7 out of 10                         |
| Nausea             | 7.4 out of 10                       |
| Costs to build     | £10,500                             |
| First ticket price | £11                                 |
| Research           | £1,300, after Waltzer and Scrambler |
| Light after dark   | Reaches 14 m                        |

## Model

| File                                                              | What it is     | Size    | Triangles, from near to far | Made by                                                     |
| ----------------------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------------- |
| [`breakdance-floor`](../../../public/models/breakdance-floor.glb) | The whole Ride | 1542 KB | 144,600, 53,150, 9,717      | [Code](../../../scripts/models/sources/breakdance-floor.ts) |

Its parts, which the game can move or show one at a time:

- `breakdance-floor`: `static`, `ram`, `deck`, `record`, `trainer-0`, `trainer-1`, `trainer-2`, `trainer-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=breakdance-floor>.

The numbers come from [its definition](../../../src/simulation/content/rides/breakdance-floor.json).

## More pictures

![Breakdance Floor in a park](../../../docs/screenshots/breakdance-floor.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
