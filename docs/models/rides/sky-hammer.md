<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Sky Hammer

Test your strength! A fairground mallet swings almost right over the top.

![Sky Hammer](../../../public/pictures/ride-sky-hammer.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `pendulum` engine |
| Size               | 8 by 5 tiles, 24.4 m high       |
| Room for           | 16 riders                       |
| One ride takes     | 88 seconds                      |
| Excitement         | 8.3 out of 10                   |
| Intensity          | 8.8 out of 10                   |
| Nausea             | 8 out of 10                     |
| Costs to build     | £16,400                         |
| First ticket price | £12.50                          |
| Research           | £2,400, after Axe Swing         |
| Light after dark   | Reaches 14 m                    |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`sky-hammer`](../../../public/models/sky-hammer.glb) | The whole Ride | 1982 KB | 135,272, 61,802, 9,212      | [Code](../../../scripts/models/sources/sky-hammer.ts) |

Its parts, which the game can move or show one at a time:

- `sky-hammer`: `static`, `swing`, `cradle`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=sky-hammer>.

The numbers come from [its definition](../../../src/simulation/content/rides/sky-hammer.json).

## More pictures

![Sky Hammer in a park](../../../docs/screenshots/sky-hammer.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
