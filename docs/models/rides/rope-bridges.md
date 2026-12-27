<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Rope Bridges

Climb the net, cross the swaying bridges from tower to tower, then slide home.

![Rope Bridges](../../../public/pictures/ride-rope-bridges.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `route` engine |
| Size               | 7 by 6 tiles, 10.5 m high    |
| Room for           | 14 riders                    |
| One ride takes     | 41 seconds                   |
| Excitement         | 3.4 out of 10                |
| Intensity          | 1.7 out of 10                |
| Nausea             | 0.6 out of 10                |
| Costs to build     | £3,100                       |
| First ticket price | £4                           |
| Research           | £350, after Gallopers        |
| Light after dark   | Reaches 10 m                 |

## Model

| File                                                      | What it is     | Size    | Triangles, from near to far | Made by                                                 |
| --------------------------------------------------------- | -------------- | ------- | --------------------------- | ------------------------------------------------------- |
| [`rope-bridges`](../../../public/models/rope-bridges.glb) | The whole Ride | 2191 KB | 166,052, 39,971, 8,890      | [Code](../../../scripts/models/sources/rope-bridges.ts) |

Its parts, which the game can move or show one at a time:

- `rope-bridges`: `static`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=rope-bridges>.

The numbers come from [its definition](../../../src/simulation/content/rides/rope-bridges.json).

## More pictures

![Rope Bridges in a park](../../../docs/screenshots/rope-bridges.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
