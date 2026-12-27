<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Penny Farthings

High bicycles that roll over the hills of a little cycle track, under one enormous wheel.

![Penny Farthings](../../../public/pictures/ride-penny-farthings.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `carousel` engine |
| Size               | 5 by 5 tiles, 9.4 m high        |
| Room for           | 16 riders                       |
| One ride takes     | 80 seconds                      |
| Excitement         | 4.5 out of 10                   |
| Intensity          | 2.4 out of 10                   |
| Nausea             | 1.5 out of 10                   |
| Costs to build     | £5,400                          |
| First ticket price | £6.50                           |
| Research           | £500, after Gallopers           |
| Light after dark   | Reaches 11 m                    |

## Model

| File                                                            | What it is     | Size    | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------------- |
| [`penny-farthings`](../../../public/models/penny-farthings.glb) | The whole Ride | 1764 KB | 119,228, 62,712, 5,982      | [Code](../../../scripts/models/sources/penny-farthings.ts) |

Its parts, which the game can move or show one at a time:

- `penny-farthings`: `static`, `deck`, `mount-0`, `mount-1`, `mount-2`, `mount-3`, `roll-0`, `roll-1`, `pole`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=penny-farthings>.

The numbers come from [its definition](../../../src/simulation/content/rides/penny-farthings.json).

## More pictures

![Penny Farthings in a park](../../../docs/screenshots/penny-farthings.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
