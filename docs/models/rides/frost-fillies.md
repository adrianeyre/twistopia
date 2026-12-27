<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Frost Fillies

Snow-white fillies leap one after another round a crystal palace, with sleighs for two.

![Frost Fillies](../../../public/pictures/ride-frost-fillies.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `carousel` engine |
| Size               | 5 by 5 tiles, 10.6 m high       |
| Room for           | 20 riders                       |
| One ride takes     | 84 seconds                      |
| Excitement         | 4.4 out of 10                   |
| Intensity          | 2.3 out of 10                   |
| Nausea             | 2.1 out of 10                   |
| Costs to build     | £5,800                          |
| First ticket price | £7                              |
| Research           | £600, after Swan Circle         |
| Light after dark   | Reaches 12 m                    |

## Model

| File                                                        | What it is     | Size    | Triangles, from near to far | Made by                                                  |
| ----------------------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------------- |
| [`frost-fillies`](../../../public/models/frost-fillies.glb) | The whole Ride | 1874 KB | 130,534, 63,030, 6,584      | [Code](../../../scripts/models/sources/frost-fillies.ts) |

Its parts, which the game can move or show one at a time:

- `frost-fillies`: `static`, `deck`, `mount-0`, `mount-1`, `mount-2`, `mount-3`, `pole`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=frost-fillies>.

The numbers come from [its definition](../../../src/simulation/content/rides/frost-fillies.json).

## More pictures

![Frost Fillies in a park](../../../docs/screenshots/frost-fillies.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
