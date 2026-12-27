<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Jungle Parade

Elephants, tigers and giraffes on parade, with log seats for two behind them.

![Jungle Parade](../../../public/pictures/ride-jungle-parade.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `carousel` engine |
| Size               | 6 by 6 tiles, 10.4 m high       |
| Room for           | 24 riders                       |
| One ride takes     | 90 seconds                      |
| Excitement         | 4.3 out of 10                   |
| Intensity          | 1.5 out of 10                   |
| Nausea             | 1.4 out of 10                   |
| Costs to build     | £6,100                          |
| First ticket price | £7                              |
| Research           | £600, after Sea Horses          |
| Light after dark   | Reaches 13 m                    |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`jungle-parade`](../../../public/models/jungle-parade.glb) | The whole Ride | 3437 KB | 266,516, 115,714, 10,106    | [Code](../../../scripts/models/sources/jungle-parade.ts) |

Its parts, which the game can move or show one at a time:

- `jungle-parade`: `static`, `deck`, `mount-0`, `mount-1`, `mount-2`, `mount-3`, `mount-4`, `mount-5`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=jungle-parade>.

The numbers come from [its definition](../../../src/simulation/content/rides/jungle-parade.json).

## More pictures

![Jungle Parade in a park](../../../docs/screenshots/jungle-parade.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
