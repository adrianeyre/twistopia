<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Rocking Tug

A cheerful little tug spins about as she rocks up and over the harbour waves.

![Rocking Tug](../../../public/pictures/ride-rocking-tug.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `pendulum` engine |
| Size               | 5 by 4 tiles, 6.6 m high        |
| Room for           | 12 riders                       |
| One ride takes     | 62 seconds                      |
| Excitement         | 4.1 out of 10                   |
| Intensity          | 2.9 out of 10                   |
| Nausea             | 3.9 out of 10                   |
| Costs to build     | £4,000                          |
| First ticket price | £5.50                           |
| Research           | £360, after Helter Skelter      |
| Light after dark   | Reaches 10 m                    |

## Model

| File                                                    | What it is     | Size    | Triangles, from near to far | Made by                                                |
| ------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------ |
| [`rocking-tug`](../../../public/models/rocking-tug.glb) | The whole Ride | 1731 KB | 110,646, 47,554, 10,180     | [Code](../../../scripts/models/sources/rocking-tug.ts) |

Its parts, which the game can move or show one at a time:

- `rocking-tug`: `static`, `swing`, `disc`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=rocking-tug>.

The numbers come from [its definition](../../../src/simulation/content/rides/rocking-tug.json).

## More pictures

![Rocking Tug in a park](../../../docs/screenshots/rocking-tug.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
