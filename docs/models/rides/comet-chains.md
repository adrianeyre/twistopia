<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Comet Chains

A blazing comet whips its chairs round so fast that they fly out almost flat.

![Comet Chains](../../../public/pictures/ride-comet-chains.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `swing` engine |
| Size               | 6 by 6 tiles, 14.5 m high    |
| Room for           | 24 riders                    |
| One ride takes     | 84 seconds                   |
| Excitement         | 6.1 out of 10                |
| Intensity          | 6 out of 10                  |
| Nausea             | 5 out of 10                  |
| Costs to build     | £9,200                       |
| First ticket price | £9                           |
| Research           | £1,100, after Wave Swinger   |
| Light after dark   | Reaches 13 m                 |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`comet-chains`](../../../public/models/comet-chains.glb) | The whole Ride | 1441 KB | 110,072, 46,402, 7,704      | [Code](../../../scripts/models/sources/comet-chains.ts) |

Its parts, which the game can move or show one at a time:

- `comet-chains`: `static`, `ring`, `lift`, `chair-0`, `chair-1`, `chair-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=comet-chains>.

The numbers come from [its definition](../../../src/simulation/content/rides/comet-chains.json).

## More pictures

![Comet Chains in a park](../../../docs/screenshots/comet-chains.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
