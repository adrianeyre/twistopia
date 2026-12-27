<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Chair-o-Planes

Chairs on long chains that fly out wider as the ring spins faster.

![Chair-o-Planes](../../../public/pictures/ride-chair-o-planes.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `swing` engine |
| Size               | 5 by 5 tiles, 8.8 m high     |
| Room for           | 24 riders                    |
| One ride takes     | 70 seconds                   |
| Excitement         | 4.4 out of 10                |
| Intensity          | 3.9 out of 10                |
| Nausea             | 3.5 out of 10                |
| Costs to build     | £4,200                       |
| First ticket price | £6                           |
| Research           | £450, after Gallopers        |
| Light after dark   | Reaches 10 m                 |

## Model

| File                                                          | What it is     | Size    | Triangles, from near to far | Made by                                                   |
| ------------------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------------- |
| [`chair-o-planes`](../../../public/models/chair-o-planes.glb) | The whole Ride | 1577 KB | 147,968, 52,398, 4,422      | [Code](../../../scripts/models/sources/chair-o-planes.ts) |

Its parts, which the game can move or show one at a time:

- `chair-o-planes`: `static`, `ring`, `chair-0`, `chair-1`, `chair-2`, `chair-3`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=chair-o-planes>.

The numbers come from [its definition](../../../src/simulation/content/rides/chair-o-planes.json).

## More pictures

![Chair-o-Planes in a park](../../../docs/screenshots/chair-o-planes.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
