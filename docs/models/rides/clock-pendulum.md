<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Clock Pendulum

A cuckoo clock keeps time with a swinging balcony that always stays level.

![Clock Pendulum](../../../public/pictures/ride-clock-pendulum.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `pendulum` engine |
| Size               | 4 by 3 tiles, 10.7 m high       |
| Room for           | 10 riders                       |
| One ride takes     | 54 seconds                      |
| Excitement         | 3.7 out of 10                   |
| Intensity          | 2.2 out of 10                   |
| Nausea             | 2.4 out of 10                   |
| Costs to build     | £3,400                          |
| First ticket price | £5                              |
| Research           | £420, after Rocking Tug         |
| Light after dark   | Reaches 8 m                     |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`clock-pendulum`](../../../public/models/clock-pendulum.glb) | The whole Ride | 1826 KB | 133,494, 50,848, 7,632      | [Code](../../../scripts/models/sources/clock-pendulum.ts) |

Its parts, which the game can move or show one at a time:

- `clock-pendulum`: `static`, `swing`, `cradle`, `hands`, `cog-0`, `cog-1`, `cog-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=clock-pendulum>.

The numbers come from [its definition](../../../src/simulation/content/rides/clock-pendulum.json).

## More pictures

![Clock Pendulum in a park](../../../docs/screenshots/clock-pendulum.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
