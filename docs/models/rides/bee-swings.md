<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bee Swings

Ten busy bees carry you round a giant honey dipper, under a roof of dripping honeycomb.

![Bee Swings](../../../public/pictures/ride-bee-swings.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `swing` engine |
| Size               | 4 by 4 tiles, 10.2 m high    |
| Room for           | 10 riders                    |
| One ride takes     | 60 seconds                   |
| Excitement         | 3.9 out of 10                |
| Intensity          | 2.7 out of 10                |
| Nausea             | 2.6 out of 10                |
| Costs to build     | £3,000                       |
| First ticket price | £5                           |
| Research           | £350, after Bumblebees       |
| Light after dark   | Reaches 8 m                  |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`bee-swings`](../../../public/models/bee-swings.glb) | The whole Ride | 1312 KB | 102,596, 47,772, 7,632      | [Code](../../../scripts/models/sources/bee-swings.ts) |

Its parts, which the game can move or show one at a time:

- `bee-swings`: `static`, `ring`, `lift`, `chair-0`, `chair-1`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bee-swings>.

The numbers come from [its definition](../../../src/simulation/content/rides/bee-swings.json).

## More pictures

![Bee Swings in a park](../../../docs/screenshots/bee-swings.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
