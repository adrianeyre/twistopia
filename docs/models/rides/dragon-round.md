<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Dragon Round

Three long dragons ripple round a smoking volcano, each chasing the next one's tail.

![Dragon Round](../../../public/pictures/ride-dragon-round.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `carousel` engine |
| Size               | 6 by 6 tiles, 10.4 m high       |
| Room for           | 18 riders                       |
| One ride takes     | 88 seconds                      |
| Excitement         | 5.3 out of 10                   |
| Intensity          | 3.2 out of 10                   |
| Nausea             | 2.9 out of 10                   |
| Costs to build     | £7,400                          |
| First ticket price | £8                              |
| Research           | £900, after Star Steeds         |
| Light after dark   | Reaches 13 m                    |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`dragon-round`](../../../public/models/dragon-round.glb) | The whole Ride | 1496 KB | 162,086, 67,600, 7,960      | [Code](../../../scripts/models/sources/dragon-round.ts) |

Its parts, which the game can move or show one at a time:

- `dragon-round`: `static`, `deck`, `mount-0`, `mount-1`, `mount-2`, `mount-3`, `mount-4`, `mount-5`, `mount-6`, `mount-7`, `mount-8`, `mount-9`, `mount-10`, `mount-11`, `pole`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=dragon-round>.

The numbers come from [its definition](../../../src/simulation/content/rides/dragon-round.json).

## More pictures

![Dragon Round in a park](../../../docs/screenshots/dragon-round.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
