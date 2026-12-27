<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Loop Swing

A crescent moon swings higher and higher, until it sails right over the top of the sun.

![Loop Swing](../../../public/pictures/ride-loop-swing.webp)

## In the game

|                    |                               |
| ------------------ | ----------------------------- |
| Kind               | Ride with the `thrill` engine |
| Size               | 7 by 4 tiles, 19.4 m high     |
| Room for           | 16 riders                     |
| One ride takes     | 62 seconds                    |
| Excitement         | 7.4 out of 10                 |
| Intensity          | 7.4 out of 10                 |
| Nausea             | 6.8 out of 10                 |
| Costs to build     | £10,500                       |
| First ticket price | £11.50                        |
| Research           | £1,500, after Pirate Galleon  |
| Light after dark   | Reaches 13 m                  |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`loop-swing`](../../../public/models/loop-swing.glb) | The whole Ride | 1810 KB | 125,568, 39,042, 8,196      | [Code](../../../scripts/models/sources/loop-swing.ts) |

Its parts, which the game can move or show one at a time:

- `loop-swing`: `static`, `swing`, `moon`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=loop-swing>.

The numbers come from [its definition](../../../src/simulation/content/rides/loop-swing.json).

## More pictures

![Loop Swing in a park](../../../docs/screenshots/loop-swing.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
