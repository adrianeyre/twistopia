<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Swan Boats

Glide round a heart-shaped lake in a big white swan, past lilies, a willow and a bandstand.

![Swan Boats](../../../public/pictures/ride-swan-boats.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `water` engine |
| Size               | 10 by 9 tiles, 8.5 m high    |
| Room for           | 14 riders                    |
| One ride takes     | 64 seconds                   |
| Excitement         | 2.9 out of 10                |
| Intensity          | 0.7 out of 10                |
| Nausea             | 0.5 out of 10                |
| Costs to build     | £5,200                       |
| First ticket price | £4.50                        |
| Research           | £450, after Gallopers        |
| Light after dark   | Reaches 15 m                 |

## Model

| File                                                  | What it is     | Size    | Triangles, from near to far | Made by                                               |
| ----------------------------------------------------- | -------------- | ------- | --------------------------- | ----------------------------------------------------- |
| [`swan-boats`](../../../public/models/swan-boats.glb) | The whole Ride | 2130 KB | 166,540, 54,864, 7,586      | [Code](../../../scripts/models/sources/swan-boats.ts) |

Its parts, which the game can move or show one at a time:

- `swan-boats`: `static`, `boat-0`, `boat-1`, `boat-2`, `cygnets`, `dragonfly`, `foam-0`, `foam-1`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=swan-boats>.

The numbers come from [its definition](../../../src/simulation/content/rides/swan-boats.json).

## More pictures

![Swan Boats in a park](../../../docs/screenshots/swan-boats.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
