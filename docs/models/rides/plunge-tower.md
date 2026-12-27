<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Plunge Tower

Climb a glittering tower, hang above the park for a moment, then plunge.

![Plunge Tower](../../../public/pictures/ride-plunge-tower.webp)

## In the game

|                    |                                   |
| ------------------ | --------------------------------- |
| Kind               | Ride with the `drop-tower` engine |
| Size               | 4 by 4 tiles, 36 m high           |
| Room for           | 16 riders                         |
| One ride takes     | 57.3 seconds                      |
| Excitement         | 6.8 out of 10                     |
| Intensity          | 7.2 out of 10                     |
| Nausea             | 4.6 out of 10                     |
| Costs to build     | £9,800                            |
| First ticket price | £10                               |
| Research           | £1,200, after Frog Hopper         |
| Light after dark   | Reaches 11 m                      |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`plunge-tower`](../../../public/models/plunge-tower.glb) | The whole Ride | 1576 KB | 127,404, 38,340, 6,992      | [Code](../../../scripts/models/sources/plunge-tower.ts) |

Its parts, which the game can move or show one at a time:

- `plunge-tower`: `static`, `carriage`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=plunge-tower>.

The numbers come from [its definition](../../../src/simulation/content/rides/plunge-tower.json).

## More pictures

![Plunge Tower in a park](../../../docs/screenshots/plunge-tower.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
