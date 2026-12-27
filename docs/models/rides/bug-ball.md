<!-- Written by "pnpm run docs:models". Do not edit it by hand. -->

# Bug Ball

Beetles, ants and grasshoppers balance on rolling balls at a picnic under a glitter ball.

![Bug Ball](../../../public/pictures/ride-bug-ball.webp)

## In the game

|                    |                                 |
| ------------------ | ------------------------------- |
| Kind               | Ride with the `carousel` engine |
| Size               | 4 by 4 tiles, 6.9 m high        |
| Room for           | 10 riders                       |
| One ride takes     | 65 seconds                      |
| Excitement         | 3.7 out of 10                   |
| Intensity          | 1.6 out of 10                   |
| Nausea             | 1.5 out of 10                   |
| Costs to build     | £2,900                          |
| First ticket price | £4.80                           |
| Research           | £280, after Gallopers           |
| Light after dark   | Reaches 9 m                     |

## Model

| File                                              | What it is     | Size    | Triangles, from near to far | Made by                                             |
| ------------------------------------------------- | -------------- | ------- | --------------------------- | --------------------------------------------------- |
| [`bug-ball`](../../../public/models/bug-ball.glb) | The whole Ride | 1924 KB | 131,898, 61,642, 8,002      | [Code](../../../scripts/models/sources/bug-ball.ts) |

Its parts, which the game can move or show one at a time:

- `bug-ball`: `static`, `deck`, `mount-0`, `mount-1`, `mount-2`, `mount-3`, `roll-0`, `roll-1`, `roll-2`

To look at it from every side, run `pnpm run dev` and open <http://localhost:3240/viewer.html?model=bug-ball>.

The numbers come from [its definition](../../../src/simulation/content/rides/bug-ball.json).

## More pictures

![Bug Ball in a park](../../../docs/screenshots/bug-ball.jpg)

[Other Rides](../README.md#other-rides) · [All models](../README.md)
