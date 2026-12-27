<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bell Ringer

A giant hammer sends you up the strength tester. Will this swing be the one that rings the bell?

![Bell Ringer](../../../public/pictures/ride-bell-ringer.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `drop-tower` engine |
| Size               | 4 by 3 tiles, 19 m high           |
| Room for           | 8 riders                          |
| One ride takes     | 43.55 seconds                     |
| Excitement         | 4.7 out of 10                     |
| Intensity          | 4 out of 10                       |
| Nausea             | 2.9 out of 10                     |
| Costs to build     | £3,400                            |
| First ticket price | £5.60                             |
| Research           | £450, after Frog Hopper           |
| Light after dark   | Reaches 10 m                      |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`bell-ringer`](../../../public/models/bell-ringer.glb) | The whole Ride | 1436 KB | 95,294, 40,024, 4,874       | [Code](../../../scripts/models/sources/bell-ringer.ts) |

Its parts, which the game can move or show one at a time:

- `bell-ringer`: `static`, `bell`, `hammer`, `carriage`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bell-ringer>.

The numbers come from [its definition](../../../src/simulation/content/rides/bell-ringer.json).

## More pictures

![Bell Ringer in a park](../../../docs/screenshots/bell-ringer.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
