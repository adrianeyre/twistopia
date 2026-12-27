<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Anchor Drop

A colossal anchor swings from its chain, with a crew on each of its iron arms.

![Anchor Drop](../../../public/pictures/ride-anchor-drop.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `pendulum` engine |
| Size               | 7 by 4 tiles, 15.8 m high       |
| Room for           | 24 riders                       |
| One ride takes     | 70 seconds                      |
| Excitement         | 6.7 out of 10                   |
| Intensity          | 6.8 out of 10                   |
| Nausea             | 6 out of 10                     |
| Costs to build     | £10,600                         |
| First ticket price | £10                             |
| Research           | £1,250, after Pirate Galleon    |
| Light after dark   | Reaches 12 m                    |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`anchor-drop`](../../../public/models/anchor-drop.glb) | The whole Ride | 1755 KB | 120,070, 50,838, 9,394      | [Code](../../../scripts/models/sources/anchor-drop.ts) |

Its parts, which the game can move or show one at a time:

- `anchor-drop`: `static`, `swing`, `lamp`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=anchor-drop>.

The numbers come from [its definition](../../../src/simulation/content/rides/anchor-drop.json).

## More pictures

![Anchor Drop in a park](../../../docs/screenshots/anchor-drop.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
