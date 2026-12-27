<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Waltzer

Tubs that whirl over the hills as the floor goes round. The louder you scream, the faster they spin.

![Waltzer](../../../public/pictures/ride-waltzer.webp)

## In the game

|                    |                                |
| ------------------ | ------------------------------ |
| Kind               | Ride with the `spinner` engine |
| Size               | 5 by 5 tiles, 7.6 m high       |
| Room for           | 30 riders                      |
| One ride takes     | 70 seconds                     |
| Excitement         | 5.6 out of 10                  |
| Intensity          | 5.2 out of 10                  |
| Nausea             | 6.4 out of 10                  |
| Costs to build     | £5,600                         |
| First ticket price | £7.50                          |
| Research           | £600, after Teacups            |
| Light after dark   | Reaches 12 m                   |

## Model

| File                                            | What it is     | Size    | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------- |
| [`waltzer`](../../../public/models/waltzer.glb) | The whole Ride | 1857 KB | 131,860, 60,776, 6,552      | [Code](../../../scripts/models/sources/waltzer.ts) |

Its parts, which the game can move or show one at a time:

- `waltzer`: `static`, `deck`, `board`, `car-0`, `car-1`, `car-2`, `car-3`, `car-4`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=waltzer>.

The numbers come from [its definition](../../../src/simulation/content/rides/waltzer.json).

## More pictures

![Waltzer in a park](../../../docs/screenshots/waltzer.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
