<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Lighthouse Leap

A lifeboat is winched to the top of the lighthouse for a fine sea view, then dropped to ride the waves.

![Lighthouse Leap](../../../public/pictures/ride-lighthouse-leap.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `drop-tower` engine |
| Size               | 5 by 4 tiles, 26 m high           |
| Room for           | 10 riders                         |
| One ride takes     | 58.5 seconds                      |
| Excitement         | 5.9 out of 10                     |
| Intensity          | 5.2 out of 10                     |
| Nausea             | 3.9 out of 10                     |
| Costs to build     | £7,200                            |
| First ticket price | £8.50                             |
| Research           | £800, after Frog Hopper           |
| Light after dark   | Reaches 13 m                      |

## Model

| File                                                            | What it is     | Size    | Triangles, from near to far | Made by                                                    |
| --------------------------------------------------------------- | -------------- | ------- | --------------------------- | ---------------------------------------------------------- |
| [`lighthouse-leap`](../../../public/models/lighthouse-leap.glb) | The whole Ride | 1519 KB | 114,466, 36,480, 7,276      | [Code](../../../scripts/models/sources/lighthouse-leap.ts) |

Its parts, which the game can move or show one at a time:

- `lighthouse-leap`: `static`, `lamp`, `carriage`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=lighthouse-leap>.

The numbers come from [its definition](../../../src/simulation/content/rides/lighthouse-leap.json).

## More pictures

![Lighthouse Leap in a park](../../../docs/screenshots/lighthouse-leap.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
