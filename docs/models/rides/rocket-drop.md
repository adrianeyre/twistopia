<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Rocket Drop

Three, two, one, lift off! Boosters blast you up a column of fire, then let you fall back to Earth.

![Rocket Drop](../../../public/pictures/ride-rocket-drop.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `drop-tower` engine |
| Size               | 4 by 4 tiles, 32 m high           |
| Room for           | 12 riders                         |
| One ride takes     | 44.3 seconds                      |
| Excitement         | 6.6 out of 10                     |
| Intensity          | 6.8 out of 10                     |
| Nausea             | 4.4 out of 10                     |
| Costs to build     | £8,800                            |
| First ticket price | £9.50                             |
| Research           | £1,000, after Frog Hopper         |
| Light after dark   | Reaches 11 m                      |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`rocket-drop`](../../../public/models/rocket-drop.glb) | The whole Ride | 1625 KB | 126,672, 41,560, 7,146      | [Code](../../../scripts/models/sources/rocket-drop.ts) |

Its parts, which the game can move or show one at a time:

- `rocket-drop`: `static`, `carriage`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=rocket-drop>.

The numbers come from [its definition](../../../src/simulation/content/rides/rocket-drop.json).

## More pictures

![Rocket Drop in a park](../../../docs/screenshots/rocket-drop.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
