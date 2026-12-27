<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Maypole

Long ribbons carry you wide round a village maypole, over a green full of daisies.

![Maypole](../../../public/pictures/ride-maypole.webp)

## In the game

|                    |                              |
| ------------------ | ---------------------------- |
| Kind               | Ride with the `swing` engine |
| Size               | 5 by 5 tiles, 11.6 m high    |
| Room for           | 12 riders                    |
| One ride takes     | 70 seconds                   |
| Excitement         | 3.6 out of 10                |
| Intensity          | 2.6 out of 10                |
| Nausea             | 2.3 out of 10                |
| Costs to build     | £2,600                       |
| First ticket price | £4.50                        |
| Research           | £320, after Gallopers        |
| Light after dark   | Reaches 9 m                  |

## Model

| File                                            | What it is     | Size    | Triangles, from near to far | Made by                                            |
| ----------------------------------------------- | -------------- | ------- | --------------------------- | -------------------------------------------------- |
| [`maypole`](../../../public/models/maypole.glb) | The whole Ride | 1664 KB | 164,100, 49,242, 7,134      | [Code](../../../scripts/models/sources/maypole.ts) |

Its parts, which the game can move or show one at a time:

- `maypole`: `static`, `ring`, `chair-0`, `chair-1`, `chair-2`, `chair-3`, `chair-4`, `chair-5`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=maypole>.

The numbers come from [its definition](../../../src/simulation/content/rides/maypole.json).

## More pictures

![Maypole in a park](../../../docs/screenshots/maypole.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
